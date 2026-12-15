import { TransactionRunner } from '../config/database';
import { LIMITES } from '../config/env';
import {
  AtualizarBingoDTO,
  BingoDetalheResponse,
  BingoResumoResponse,
  CartelaResponse,
  CriarBingoDTO,
  GanhadorBingoResponse,
  NumeroSorteadoDTO,
  SorteioBingoResponse,
} from '../dtos/bingo.dto';
import { Bingo, StatusBingo, StatusCartela } from '../models/bingo.model';
import { BingoRepository } from '../repositories/bingo.repository';
import { CartelaBingoRepository } from '../repositories/cartela-bingo.repository';
import { ClienteRepository } from '../repositories/cliente.repository';
import { PedidoRepository } from '../repositories/pedido.repository';
import { AppError } from '../utils/AppError';
import { avaliarCartela, gerarCartelasUnicas, PremioBingo } from '../utils/bingo-regras';
import { nomeParaExibicao } from '../utils/nome-exibicao';
import { Paginado, Paginacao } from '../utils/paginacao';
import { Validador } from '../utils/validador';
import { EncerramentoPedidoService } from './encerramento-pedido.service';

const STATUS_BINGO = Object.values(StatusBingo);
const STATUS_CARTELA = Object.values(StatusCartela);
const ORDEM_PREMIO: Record<PremioBingo, number> = { quadra: 1, linha: 2, cartela_cheia: 3 };

export class BingoService {
  constructor(
    private bingoRepository: BingoRepository,
    private cartelaRepository: CartelaBingoRepository,
    private pedidoRepository: PedidoRepository,
    private clienteRepository: ClienteRepository,
    private encerramento: EncerramentoPedidoService,
    private transacoes: TransactionRunner
  ) {}

  // ---------------------------- Público ----------------------------
  async listar(statusBruto: unknown, paginacao: Paginacao): Promise<Paginado<BingoResumoResponse>> {
    const status = this.lerStatusFiltro(statusBruto);
    await this.encerramento.expirarPendentes();
    const { dados, total } = await this.bingoRepository.listar(status, paginacao);
    const disponiveis = await this.cartelaRepository.contarDisponiveis(dados.map((b) => b.id));
    return { dados: dados.map((b) => this.resumir(b, disponiveis.get(b.id) ?? 0)), total };
  }

  async buscarPorId(id: number): Promise<BingoDetalheResponse> {
    const bingo = await this.obter(id);
    await this.encerramento.expirarPendentes();
    const disponiveis = await this.cartelaRepository.contarDisponiveis([id]);
    return this.detalhar(bingo, disponiveis.get(id) ?? 0);
  }

  async listarCartelas(id: number, statusBruto: unknown): Promise<{ dados: CartelaResponse[] }> {
    await this.obter(id);
    let status: StatusCartela | undefined;
    if (statusBruto !== undefined && statusBruto !== '') {
      if (typeof statusBruto !== 'string' || !STATUS_CARTELA.includes(statusBruto as StatusCartela)) {
        throw new AppError('Dados inválidos.', 400, 'VALIDACAO', { status: `Deve ser um de: ${STATUS_CARTELA.join(', ')}.` });
      }
      status = statusBruto as StatusCartela;
    }

    await this.encerramento.expirarPendentes();
    const cartelas = await this.cartelaRepository.listarPorBingo(id, status);
    // A cartela não expõe o dono (LGPD): só id, números e status.
    return { dados: cartelas.map((c) => ({ id: c.id, numeros: c.numeros, status: c.status })) };
  }

  async sorteio(id: number): Promise<SorteioBingoResponse> {
    const bingo = await this.obter(id);
    return { numerosSorteados: bingo.numerosSorteados, ganhadores: await this.calcularGanhadores(bingo) };
  }

  // ---------------------------- Admin ----------------------------
  async criar(dto: CriarBingoDTO): Promise<BingoDetalheResponse> {
    const v = new Validador();
    const titulo = v.texto('titulo', dto?.titulo, { max: 120 });
    const descricao = v.texto('descricao', dto?.descricao, { obrigatorio: false, max: 2000 });
    const premio = v.texto('premio', dto?.premio, { max: 200 });
    const dataHora = v.data('dataHora', dto?.dataHora, { futura: true });
    const precoCartela = v.inteiro('precoCartela', dto?.precoCartela, { min: 1, max: 100_000_00 });
    const quantidade = v.inteiro('quantidadeCartelas', dto?.quantidadeCartelas, {
      min: 1,
      max: LIMITES.MAX_CARTELAS_BINGO,
    });
    const youtubeUrl = v.url('youtubeUrl', dto?.youtubeUrl);
    v.validar();

    const cartelas = gerarCartelasUnicas(quantidade!);

    // Bingo e todas as cartelas nascem juntos: ou existem os dois, ou nenhum.
    const bingo = await this.transacoes.executar(async (tx) => {
      const criado = await this.bingoRepository.criar(
        {
          titulo: titulo!,
          descricao,
          valorCartela: precoCartela!,
          premio: premio!,
          dataEvento: dataHora!,
          linkTransmissao: youtubeUrl,
        },
        tx
      );
      await this.cartelaRepository.criarVarias(criado.id, cartelas, tx);
      return criado;
    });

    return this.detalhar(bingo, quantidade!);
  }

  async atualizar(id: number, dto: AtualizarBingoDTO): Promise<BingoDetalheResponse> {
    const bingo = await this.obter(id);
    if (bingo.status === StatusBingo.ENCERRADO) {
      throw new AppError('Bingo encerrado não pode ser alterado.', 422, 'BINGO_ENCERRADO');
    }

    const v = new Validador();
    const titulo = v.texto('titulo', dto?.titulo, { obrigatorio: false, max: 120 });
    const descricao = v.texto('descricao', dto?.descricao, { obrigatorio: false, max: 2000 });
    const premio = v.texto('premio', dto?.premio, { obrigatorio: false, max: 200 });
    const dataHora = v.data('dataHora', dto?.dataHora, { obrigatorio: false, futura: true });
    const youtubeUrl = v.url('youtubeUrl', dto?.youtubeUrl);

    let status: StatusBingo | undefined;
    if (dto?.status !== undefined) {
      if (!STATUS_BINGO.includes(dto.status)) {
        v.falhar('status', `Deve ser um de: ${STATUS_BINGO.join(', ')}.`);
      } else {
        status = dto.status;
      }
    }
    if (dto?.aoVivo !== undefined && typeof dto.aoVivo !== 'boolean') {
      v.falhar('aoVivo', 'Deve ser verdadeiro ou falso.');
    }
    v.validar();

    // aoVivo=true inicia a transmissão: fecha as vendas (status em_andamento).
    if (dto?.aoVivo === true && status === undefined) status = StatusBingo.EM_ANDAMENTO;

    const atualizado = await this.bingoRepository.atualizar(id, {
      titulo,
      descricao,
      premio,
      dataEvento: dataHora,
      linkTransmissao: youtubeUrl,
      status,
    });
    if (!atualizado) throw this.naoEncontrado();

    const disponiveis = await this.cartelaRepository.contarDisponiveis([id]);
    return this.detalhar(atualizado, disponiveis.get(id) ?? 0);
  }

  /**
   * Registra uma bola sorteada. Regras:
   *  - só com vendas abertas ou jogo em andamento; a 1ª bola fecha as vendas (em_andamento);
   *  - número entre 1 e 75, sem repetir (a checagem é atômica no banco);
   *  - concorrem apenas cartelas VENDIDAS; quem completa a cartela cheia é o ganhador e encerra o bingo.
   */
  async sortearNumero(id: number, dto: NumeroSorteadoDTO): Promise<{
    numerosSorteados: number[];
    possiveisGanhadores: GanhadorBingoResponse[];
  }> {
    const bingo = await this.obter(id);
    if (bingo.status !== StatusBingo.VENDAS_ABERTAS && bingo.status !== StatusBingo.EM_ANDAMENTO) {
      throw new AppError('Este bingo não está aberto para sorteio.', 422, 'BINGO_FORA_DE_SORTEIO');
    }

    const v = new Validador();
    const numero = v.inteiro('numero', dto?.numero, { min: 1, max: LIMITES.NUMERO_MAXIMO_BINGO });
    v.validar();

    // Cancela reservas vencidas antes de abrir o jogo, para o estoque ficar consistente.
    await this.encerramento.expirarPendentes();

    const atualizado = await this.transacoes.executar(async (tx) => {
      const adicionou = await this.bingoRepository.adicionarNumeroSorteado(id, numero!, tx);
      if (!adicionou) {
        throw new AppError(`O número ${numero} já foi sorteado.`, 409, 'NUMERO_JA_SORTEADO');
      }
      if (bingo.status === StatusBingo.VENDAS_ABERTAS) {
        await this.bingoRepository.atualizar(id, { status: StatusBingo.EM_ANDAMENTO }, tx);
      }
      return (await this.bingoRepository.buscarPorId(id, tx))!;
    });

    const ganhadores = await this.calcularGanhadores(atualizado);
    const cartelaCheia = ganhadores.find((g) => g.premio === 'cartela_cheia');
    if (cartelaCheia) {
      const vencedora = (await this.cartelaRepository.buscarPorIds(id, [cartelaCheia.codigoCartela]))[0];
      await this.bingoRepository.registrarGanhador(id, vencedora?.usuarioId);
    }

    return { numerosSorteados: atualizado.numerosSorteados, possiveisGanhadores: ganhadores };
  }

  async excluir(id: number): Promise<void> {
    await this.obter(id);
    if (await this.pedidoRepository.existePedidoPagoDaCampanha('bingo', id)) {
      throw new AppError('Não é possível excluir: existem pedidos pagos neste bingo.', 409, 'CAMPANHA_COM_PEDIDOS_PAGOS');
    }
    if (await this.pedidoRepository.existePedidoPendenteDaCampanha('bingo', id)) {
      throw new AppError(
        'Não é possível excluir: existem pedidos aguardando pagamento.',
        409,
        'CAMPANHA_COM_PEDIDOS_PENDENTES'
      );
    }
    await this.bingoRepository.excluir(id);
  }

  // ---------------------------- Internos ----------------------------
  private async calcularGanhadores(bingo: Bingo): Promise<GanhadorBingoResponse[]> {
    if (bingo.numerosSorteados.length === 0) return [];

    const vendidas = await this.cartelaRepository.listarPorBingo(bingo.id, StatusCartela.VENDIDA);
    const premiadas = vendidas
      .map((c) => ({ cartela: c, premio: avaliarCartela(c.numeros, bingo.numerosSorteados) }))
      .filter((x): x is { cartela: (typeof vendidas)[number]; premio: PremioBingo } => x.premio !== null)
      .sort((a, b) => ORDEM_PREMIO[b.premio] - ORDEM_PREMIO[a.premio]);

    const clientes = await this.clienteRepository.buscarPorIds([
      ...new Set(premiadas.map((p) => p.cartela.usuarioId).filter((u): u is number => u !== undefined)),
    ]);
    const nomes = new Map(clientes.map((c) => [c.id, c.nome]));

    return premiadas.map(({ cartela, premio }) => ({
      premio,
      codigoCartela: cartela.id,
      nomeExibicao: nomeParaExibicao(nomes.get(cartela.usuarioId ?? -1) ?? 'Participante'),
    }));
  }

  private async obter(id: number): Promise<Bingo> {
    const bingo = await this.bingoRepository.buscarPorId(id);
    if (!bingo) throw this.naoEncontrado();
    return bingo;
  }

  private naoEncontrado(): AppError {
    return new AppError('Bingo não encontrado.', 404, 'BINGO_NAO_ENCONTRADO');
  }

  private lerStatusFiltro(valor: unknown): StatusBingo | undefined {
    if (valor === undefined || valor === '') return undefined;
    if (typeof valor !== 'string' || !STATUS_BINGO.includes(valor as StatusBingo)) {
      throw new AppError('Dados inválidos.', 400, 'VALIDACAO', { status: `Deve ser um de: ${STATUS_BINGO.join(', ')}.` });
    }
    return valor as StatusBingo;
  }

  private resumir(bingo: Bingo, cartelasDisponiveis: number): BingoResumoResponse {
    return {
      id: bingo.id,
      titulo: bingo.titulo,
      dataHora: bingo.dataEvento,
      status: bingo.status,
      precoCartela: bingo.valorCartela,
      cartelasDisponiveis,
    };
  }

  private detalhar(bingo: Bingo, cartelasDisponiveis: number): BingoDetalheResponse {
    return {
      ...this.resumir(bingo, cartelasDisponiveis),
      descricao: bingo.descricao,
      premio: bingo.premio,
      transmissao: {
        aoVivo: bingo.status === StatusBingo.EM_ANDAMENTO,
        youtubeUrl: bingo.linkTransmissao,
        inicio: bingo.dataEvento,
      },
    };
  }
}
