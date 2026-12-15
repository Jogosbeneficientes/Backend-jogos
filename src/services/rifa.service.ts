import { TransactionRunner } from '../config/database';
import { LIMITES } from '../config/env';
import {
  AtualizarRifaDTO,
  CriarRifaDTO,
  NumeroRifaResponse,
  RifaDetalheResponse,
  RifaResumoResponse,
  SorteioRifaDTO,
  SorteioRifaResponse,
} from '../dtos/rifa.dto';
import { ContagemNumeros, Rifa, StatusNumero, StatusRifa } from '../models/rifa.model';
import { ClienteRepository } from '../repositories/cliente.repository';
import { NumeroRifaRepository } from '../repositories/numero-rifa.repository';
import { PedidoRepository } from '../repositories/pedido.repository';
import { RifaRepository } from '../repositories/rifa.repository';
import { AppError } from '../utils/AppError';
import { Paginado, Paginacao } from '../utils/paginacao';
import { Validador } from '../utils/validador';
import { EncerramentoPedidoService } from './encerramento-pedido.service';

const STATUS_RIFA = Object.values(StatusRifa);

export class RifaService {
  constructor(
    private rifaRepository: RifaRepository,
    private numeroRifaRepository: NumeroRifaRepository,
    private pedidoRepository: PedidoRepository,
    private clienteRepository: ClienteRepository,
    private encerramento: EncerramentoPedidoService,
    private transacoes: TransactionRunner
  ) {}

  // ---------------------------- Público ----------------------------
  async listar(statusBruto: unknown, paginacao: Paginacao): Promise<Paginado<RifaResumoResponse>> {
    const status = this.lerStatusFiltro(statusBruto);
    await this.encerramento.expirarPendentes();
    const { dados, total } = await this.rifaRepository.listar(status, paginacao);
    const contagens = await this.numeroRifaRepository.contarPorRifa(dados.map((r) => r.id));
    return { dados: dados.map((r) => this.resumir(r, contagens.get(r.id)!)), total };
  }

  async buscarPorId(id: number): Promise<RifaDetalheResponse> {
    const rifa = await this.obter(id);
    await this.encerramento.expirarPendentes();
    const contagens = await this.numeroRifaRepository.contarPorRifa([id]);
    return this.detalhar(rifa, contagens.get(id)!);
  }

  async listarNumeros(id: number): Promise<{ numeros: NumeroRifaResponse[] }> {
    await this.obter(id);
    await this.encerramento.expirarPendentes();
    const numeros = await this.numeroRifaRepository.listarPorRifa(id);
    return { numeros: numeros.map((n) => ({ numero: n.numero, status: n.status })) };
  }

  // ---------------------------- Admin ----------------------------
  async criar(dto: CriarRifaDTO): Promise<RifaDetalheResponse> {
    const v = new Validador();
    const titulo = v.texto('titulo', dto?.titulo, { max: 120 });
    const descricao = v.texto('descricao', dto?.descricao, { obrigatorio: false, max: 2000 });
    const premio = v.texto('premio', dto?.premio, { max: 200 });
    const precoNumero = v.inteiro('precoNumero', dto?.precoNumero, { min: 1, max: 100_000_00 });
    const totalNumeros = v.inteiro('totalNumeros', dto?.totalNumeros, { min: 2, max: LIMITES.MAX_NUMEROS_RIFA });
    const dataSorteio = v.data('dataSorteio', dto?.dataSorteio, { futura: true });
    v.validar();

    const rifa = await this.rifaRepository.criar({
      titulo: titulo!,
      descricao,
      premio: premio!,
      valorNumero: precoNumero!,
      quantidadeNumeros: totalNumeros!,
      dataSorteio: dataSorteio!,
    });
    return this.detalhar(rifa, { disponiveis: rifa.quantidadeNumeros, vendidos: 0 });
  }

  async atualizar(id: number, dto: AtualizarRifaDTO): Promise<RifaDetalheResponse> {
    const rifa = await this.obter(id);
    if (rifa.status === StatusRifa.SORTEADA) {
      throw new AppError('Rifa já sorteada não pode ser alterada.', 422, 'RIFA_JA_SORTEADA');
    }

    const v = new Validador();
    const titulo = v.texto('titulo', dto?.titulo, { obrigatorio: false, max: 120 });
    const descricao = v.texto('descricao', dto?.descricao, { obrigatorio: false, max: 2000 });
    const premio = v.texto('premio', dto?.premio, { obrigatorio: false, max: 200 });
    const dataSorteio = v.data('dataSorteio', dto?.dataSorteio, { obrigatorio: false, futura: true });
    let status: StatusRifa | undefined;
    if (dto?.status !== undefined) {
      if (!STATUS_RIFA.includes(dto.status)) {
        v.falhar('status', `Deve ser um de: ${STATUS_RIFA.join(', ')}.`);
      } else if (dto.status === StatusRifa.SORTEADA) {
        v.falhar('status', 'Use POST /admin/rifas/{id}/sorteio para sortear.');
      } else {
        status = dto.status;
      }
    }
    v.validar();

    const atualizada = await this.rifaRepository.atualizar(id, { titulo, descricao, premio, dataSorteio, status });
    if (!atualizada) throw this.naoEncontrada();

    const contagens = await this.numeroRifaRepository.contarPorRifa([id]);
    return this.detalhar(atualizada, contagens.get(id)!);
  }

  /**
   * Sorteio: o admin informa o número sorteado (extração externa, ex.: transmissão ao vivo).
   * Regra: o ganhador é quem comprou (status "vendido") aquele número; se ninguém comprou, não há ganhador.
   */
  async sortear(id: number, dto: SorteioRifaDTO): Promise<SorteioRifaResponse> {
    const rifa = await this.obter(id);
    if (rifa.status === StatusRifa.SORTEADA || rifa.numeroSorteado !== undefined) {
      throw new AppError('Esta rifa já foi sorteada.', 409, 'RIFA_JA_SORTEADA');
    }
    if (rifa.status === StatusRifa.CANCELADA) {
      throw new AppError('Rifa cancelada não pode ser sorteada.', 422, 'RIFA_CANCELADA');
    }

    const v = new Validador();
    const numero = v.inteiro('numeroSorteado', dto?.numeroSorteado, { min: 1, max: rifa.quantidadeNumeros });
    v.validar();

    const registro = await this.numeroRifaRepository.buscarPorNumero(id, numero!);
    const ganhadorId = registro?.status === StatusNumero.VENDIDO ? registro.usuarioId : undefined;

    const registrado = await this.transacoes.executar((tx) =>
      this.rifaRepository.registrarSorteio(id, numero!, ganhadorId, tx)
    );
    if (!registrado) {
      throw new AppError('Esta rifa já foi sorteada.', 409, 'RIFA_JA_SORTEADA');
    }

    const cliente = ganhadorId ? await this.clienteRepository.buscarPorId(ganhadorId) : null;
    return {
      numeroSorteado: numero!,
      ganhador: cliente ? { nome: cliente.nome, contato: cliente.email ?? cliente.telefone } : null,
    };
  }

  async excluir(id: number): Promise<void> {
    await this.obter(id);
    if (await this.pedidoRepository.existePedidoPagoDaCampanha('rifa', id)) {
      throw new AppError('Não é possível excluir: existem pedidos pagos nesta rifa.', 409, 'CAMPANHA_COM_PEDIDOS_PAGOS');
    }
    if (await this.pedidoRepository.existePedidoPendenteDaCampanha('rifa', id)) {
      throw new AppError(
        'Não é possível excluir: existem pedidos aguardando pagamento. Cancele a rifa e tente depois.',
        409,
        'CAMPANHA_COM_PEDIDOS_PENDENTES'
      );
    }
    await this.rifaRepository.excluir(id);
  }

  // ---------------------------- Internos ----------------------------
  private async obter(id: number): Promise<Rifa> {
    const rifa = await this.rifaRepository.buscarPorId(id);
    if (!rifa) throw this.naoEncontrada();
    return rifa;
  }

  private naoEncontrada(): AppError {
    return new AppError('Rifa não encontrada.', 404, 'RIFA_NAO_ENCONTRADA');
  }

  private lerStatusFiltro(valor: unknown): StatusRifa | undefined {
    if (valor === undefined || valor === '') return undefined;
    if (typeof valor !== 'string' || !STATUS_RIFA.includes(valor as StatusRifa)) {
      throw new AppError('Dados inválidos.', 400, 'VALIDACAO', { status: `Deve ser um de: ${STATUS_RIFA.join(', ')}.` });
    }
    return valor as StatusRifa;
  }

  private resumir(rifa: Rifa, contagem: ContagemNumeros): RifaResumoResponse {
    return {
      id: rifa.id,
      titulo: rifa.titulo,
      descricao: rifa.descricao,
      status: rifa.status,
      precoNumero: rifa.valorNumero,
      disponiveis: contagem.disponiveis,
      vendidos: contagem.vendidos,
      dataSorteio: rifa.dataSorteio,
    };
  }

  private detalhar(rifa: Rifa, contagem: ContagemNumeros): RifaDetalheResponse {
    return {
      ...this.resumir(rifa, contagem),
      premio: rifa.premio,
      totalNumeros: rifa.quantidadeNumeros,
      numeroSorteado: rifa.numeroSorteado,
    };
  }
}
