import jwt from 'jsonwebtoken';
import { TransactionRunner } from '../config/database';
import { env, LIMITES } from '../config/env';
import { CriarPedidoDTO, PedidoAdminResponse, PedidoResponse } from '../dtos/pedido.dto';
import { CobrancaPix, PixGateway, PixGatewayError } from '../gateways/pix.gateway';
import { Pagamento, Pedido, StatusPagamento, StatusPedido, TIPOS_PEDIDO, TipoPedido } from '../models/pedido.model';
import { ClienteRepository } from '../repositories/cliente.repository';
import { FiltrosPedido, PedidoRepository } from '../repositories/pedido.repository';
import { PagamentoRepository } from '../repositories/pagamento.repository';
import { EstrategiasPedido } from '../strategies';
import { AppError } from '../utils/AppError';
import { Paginado, Paginacao } from '../utils/paginacao';
import { Validador } from '../utils/validador';
import { ClienteService } from './cliente.service';
import { EncerramentoPedidoService } from './encerramento-pedido.service';

interface PayloadTokenPedido {
  pedidoId: number;
  escopo: 'pedido';
}

export class PedidoService {
  constructor(
    private pedidoRepository: PedidoRepository,
    private pagamentoRepository: PagamentoRepository,
    private clienteRepository: ClienteRepository,
    private clienteService: ClienteService,
    private estrategias: EstrategiasPedido,
    private encerramento: EncerramentoPedidoService,
    private pixGateway: PixGateway,
    private transacoes: TransactionRunner
  ) {}

  // ---------------------------------------------------------------------------
  // Criação: reserva (transação) -> cobrança PIX (fora da transação)
  // ---------------------------------------------------------------------------
  async criar(dto: CriarPedidoDTO): Promise<PedidoResponse> {
    const v = new Validador();
    if (!TIPOS_PEDIDO.includes(dto?.tipo)) {
      v.falhar('tipo', `Deve ser um de: ${TIPOS_PEDIDO.join(', ')}.`);
    }
    const campanhaId = v.inteiro('campanhaId', dto?.campanhaId, { min: 1 });
    v.validar();

    const estrategia = this.estrategias.obter(dto.tipo);

    // Libera reservas vencidas antes de tentar reservar, para não bloquear itens "mortos".
    await this.encerramento.expirarPendentes();

    const agora = new Date();
    const expiraEm = new Date(agora.getTime() + env.pixExpiraMinutos * 60_000);

    // 1) Participante + reserva dos itens + pedido: tudo ou nada.
    const pedido = await this.transacoes.executar(async (tx) => {
      const participante = await this.clienteService.obterOuCriarParticipante(dto.participante, tx);
      const montagem = await estrategia.montar({
        tx,
        dto: { ...dto, campanhaId: campanhaId! },
        participante,
        agora,
        expiraEm,
      });
      if (
        env.pixProvider === 'asaas' &&
        montagem.valorTotal < LIMITES.VALOR_MINIMO_COBRANCA_PIX_CENTAVOS
      ) {
        throw new AppError(
          'O valor mínimo por cobrança Pix pelo Asaas é R$ 5,00. Selecione mais números ou cartelas para atingir esse total.',
          422,
          'VALOR_MINIMO_PIX'
        );
      }
      return this.pedidoRepository.criar(
        { usuarioId: participante.id, valorTotal: montagem.valorTotal, itens: montagem.itens },
        tx
      );
    });

    // 2) Cobrança no provedor. Se falhar, desfazemos a reserva (compensação).
    let pagamento: Pagamento;
    let cobranca: CobrancaPix | undefined;
    try {
      const participante = await this.clienteRepository.buscarPorId(pedido.usuarioId);
      if (!participante) {
        throw new AppError('Participante do pedido não encontrado.', 500, 'PARTICIPANTE_NAO_ENCONTRADO');
      }
      if (!participante.cpf) {
        throw new AppError('CPF do participante não encontrado.', 500, 'CPF_PARTICIPANTE_NAO_ENCONTRADO');
      }

      cobranca = await this.pixGateway.criarCobranca({
        pedidoId: pedido.id,
        valor: pedido.valorTotal,
        descricao: this.descrever(pedido),
        expiraEm,
        pagador: {
          nome: participante.nome,
          cpf: participante.cpf,
          email: participante.email,
          telefone: participante.telefone,
        },
      });
      pagamento = await this.pagamentoRepository.criar({
        pedidoId: pedido.id,
        valor: pedido.valorTotal,
        metodo: 'pix',
        codigoPix: cobranca.copiaECola,
        transacaoId: cobranca.transacaoId,
        expiraEm: cobranca.expiraEm,
      });
    } catch (erro) {
      console.error('Falha ao criar cobrança PIX:', erro);
      if (cobranca) {
        try {
          await this.pixGateway.cancelarCobranca(cobranca.transacaoId);
        } catch (erroCancelamento) {
          console.error(`Falha ao cancelar cobrança PIX ${cobranca.transacaoId}:`, erroCancelamento);
        }
      }
      await this.encerramento.encerrar(pedido, 'cancelado');
      if (erro instanceof PixGatewayError && erro.code === 'PIX_RECEIVING_KEY_MISSING') {
        throw new AppError(erro.message, 503, 'PIX_CONTA_SEM_CHAVE');
      }
      throw new AppError('Não foi possível gerar o PIX agora. Tente novamente.', 502, 'PIX_INDISPONIVEL');
    }

    const completo: Pedido = { ...pedido, pagamentos: [pagamento] };
    return this.apresentar(completo, this.gerarToken(pedido.id));
  }

  // ---------------------------------------------------------------------------
  // Consulta e cancelamento pelo próprio comprador (X-Pedido-Token)
  // ---------------------------------------------------------------------------
  async buscar(pedidoId: number, token: string | undefined): Promise<PedidoResponse> {
    this.validarToken(pedidoId, token);
    const pedido = await this.carregarAtualizado(pedidoId);
    return this.apresentar(pedido);
  }

  async cancelar(pedidoId: number, token: string | undefined): Promise<void> {
    this.validarToken(pedidoId, token);
    const pedido = await this.carregarAtualizado(pedidoId);

    if (pedido.status === StatusPedido.PAGO) {
      throw new AppError('Pedido já pago não pode ser cancelado.', 409, 'PEDIDO_JA_PAGO');
    }
    if (pedido.status === StatusPedido.PENDENTE) {
      const encerrado = await this.encerramento.encerrar(pedido, 'cancelado');
      if (!encerrado) {
        // Perdeu a corrida: provavelmente o pagamento acabou de ser confirmado.
        const atual = await this.pedidoRepository.buscarPorId(pedidoId);
        if (atual?.status === StatusPedido.PAGO) {
          throw new AppError('Pedido já pago não pode ser cancelado.', 409, 'PEDIDO_JA_PAGO');
        }
      }
    }
    // expirado/cancelado: operação idempotente, nada a fazer.
  }

  // ---------------------------------------------------------------------------
  // Administração
  // ---------------------------------------------------------------------------
  async listarAdmin(filtros: FiltrosPedido, paginacao: Paginacao): Promise<Paginado<PedidoAdminResponse>> {
    await this.encerramento.expirarPendentes();
    const { dados, total } = await this.pedidoRepository.listar(filtros, paginacao);

    const clientes = await this.clienteRepository.buscarPorIds([...new Set(dados.map((p) => p.usuarioId))]);
    const porId = new Map(clientes.map((c) => [c.id, c]));

    const resposta = await Promise.all(
      dados.map(async (pedido): Promise<PedidoAdminResponse> => {
        const base = await this.apresentar(pedido, undefined, false);
        const cliente = porId.get(pedido.usuarioId);
        const pagamento = pedido.pagamentos[pedido.pagamentos.length - 1];
        return {
          ...base,
          participante: cliente
            ? { id: cliente.id, nome: cliente.nome, contato: cliente.email ?? cliente.telefone }
            : undefined,
          pagamento: pagamento
            ? { status: pagamento.status, valor: pagamento.valor, transacaoId: pagamento.transacaoId }
            : undefined,
        };
      })
    );
    return { dados: resposta, total };
  }

  // ---------------------------------------------------------------------------
  // Internos
  // ---------------------------------------------------------------------------
  private async carregarAtualizado(pedidoId: number): Promise<Pedido> {
    let pedido = await this.pedidoRepository.buscarPorId(pedidoId);
    if (!pedido) {
      throw new AppError('Pedido não encontrado.', 404, 'PEDIDO_NAO_ENCONTRADO');
    }
    // Expiração "preguiçosa": se o PIX venceu e ninguém pagou, expira agora.
    if (this.encerramento.pedidoVenceu(pedido)) {
      await this.encerramento.encerrar(pedido, 'expirado');
      pedido = (await this.pedidoRepository.buscarPorId(pedidoId)) ?? pedido;
    }
    return pedido;
  }

  private gerarToken(pedidoId: number): string {
    const payload: PayloadTokenPedido = { pedidoId, escopo: 'pedido' };
    return jwt.sign(payload, env.jwtSecret, { expiresIn: '7d' });
  }

  private validarToken(pedidoId: number, token: string | undefined): void {
    if (!token) {
      throw new AppError('Informe o cabeçalho X-Pedido-Token.', 401, 'TOKEN_PEDIDO_AUSENTE');
    }
    try {
      const payload = jwt.verify(token, env.jwtSecret) as Partial<PayloadTokenPedido>;
      if (payload.escopo !== 'pedido' || payload.pedidoId !== pedidoId) throw new Error('escopo');
    } catch {
      throw new AppError('Token do pedido inválido para este pedido.', 403, 'TOKEN_PEDIDO_INVALIDO');
    }
  }

  private descrever(pedido: Pedido): string {
    return pedido.itens
      .map((i) => {
        const nome = { rifa: 'Rifa', bingo: 'Bingo', vaquinha: 'Vaquinha' }[i.tipo];
        const detalhe =
          i.tipo === 'rifa'
            ? `números ${i.numerosSelecionados.join(', ')}`
            : i.tipo === 'bingo'
              ? `${i.quantidade} cartela(s)`
              : 'doação';
        return `${nome} #${i.referenciaId} - ${detalhe}`;
      })
      .join('; ');
  }

  private async apresentar(pedido: Pedido, tokenPedido?: string, incluirPix = true): Promise<PedidoResponse> {
    const pagamento = pedido.pagamentos[pedido.pagamentos.length - 1];
    const pix =
      incluirPix && pedido.status === StatusPedido.PENDENTE && pagamento?.codigoPix
        ? {
            qrCodeBase64: await this.pixGateway.gerarQrCodeBase64(pagamento.codigoPix),
            copiaECola: pagamento.codigoPix,
            expiraEm:
              pagamento.expiraEm ?? new Date(pedido.criadoEm.getTime() + env.pixExpiraMinutos * 60_000),
          }
        : undefined;

    return {
      pedidoId: pedido.id,
      tokenPedido,
      status: pedido.status,
      descricao: this.descrever(pedido),
      itens: pedido.itens.map((i) => ({
        tipo: i.tipo as TipoPedido,
        campanhaId: i.referenciaId,
        quantidade: i.quantidade,
        valorUnitario: i.valorUnitario,
        // Na vaquinha, numerosSelecionados guarda o id interno da doação: não expor.
        numeros: i.tipo === 'vaquinha' ? [] : i.numerosSelecionados,
      })),
      valorTotal: pedido.valorTotal,
      pix,
      pagoEm: pagamento?.status === StatusPagamento.PAGO ? pagamento.dataPagamento : undefined,
    };
  }
}
