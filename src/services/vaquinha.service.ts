import { LIMITES } from '../config/env';
import {
  ApoiadorResponse,
  AtualizarVaquinhaDTO,
  CriarVaquinhaDTO,
  VaquinhaDetalheResponse,
  VaquinhaResumoResponse,
} from '../dtos/vaquinha.dto';
import { StatusVaquinha, Vaquinha } from '../models/vaquinha.model';
import { DoacaoRepository } from '../repositories/doacao.repository';
import { PedidoRepository } from '../repositories/pedido.repository';
import { VaquinhaRepository } from '../repositories/vaquinha.repository';
import { AppError } from '../utils/AppError';
import { Paginado, Paginacao } from '../utils/paginacao';
import { Validador } from '../utils/validador';
import { EncerramentoPedidoService } from './encerramento-pedido.service';

const STATUS_VAQUINHA = Object.values(StatusVaquinha);
const MARCOS = [25, 50, 75, 100];

export function calcularPercentual(arrecadado: number, meta: number): number {
  if (meta <= 0) return 0;
  return Math.floor((arrecadado * 100) / meta);
}

export class VaquinhaService {
  constructor(
    private vaquinhaRepository: VaquinhaRepository,
    private doacaoRepository: DoacaoRepository,
    private pedidoRepository: PedidoRepository,
    private encerramento: EncerramentoPedidoService
  ) {}

  // ---------------------------- Público ----------------------------
  async listar(statusBruto: unknown, paginacao: Paginacao): Promise<Paginado<VaquinhaResumoResponse>> {
    let status: StatusVaquinha | undefined;
    if (statusBruto !== undefined && statusBruto !== '') {
      if (typeof statusBruto !== 'string' || !STATUS_VAQUINHA.includes(statusBruto as StatusVaquinha)) {
        throw new AppError('Dados inválidos.', 400, 'VALIDACAO', { status: `Deve ser um de: ${STATUS_VAQUINHA.join(', ')}.` });
      }
      status = statusBruto as StatusVaquinha;
    }
    const { dados, total } = await this.vaquinhaRepository.listar(status, paginacao);
    return { dados: dados.map((v) => this.resumir(v)), total };
  }

  async buscarPorId(id: number): Promise<VaquinhaDetalheResponse> {
    return this.detalhar(await this.obter(id));
  }

  async listarApoiadores(id: number, paginacao: Paginacao): Promise<Paginado<ApoiadorResponse>> {
    await this.obter(id);
    const { dados, total } = await this.doacaoRepository.listarApoiadores(id, paginacao);
    return {
      // Doação anônima nunca expõe nome; as demais mostram apenas "Nome I." (LGPD).
      dados: dados.map((d) => ({
        nomeExibicao: d.anonima || !d.nomeDoadorExibicao ? 'Anônimo' : d.nomeDoadorExibicao,
        valor: d.valor,
        data: d.dataDoacao,
      })),
      total,
    };
  }

  // ---------------------------- Admin ----------------------------
  async criar(dto: CriarVaquinhaDTO): Promise<VaquinhaDetalheResponse> {
    const v = new Validador();
    const titulo = v.texto('titulo', dto?.titulo, { max: 120 });
    const descricao = v.texto('descricao', dto?.descricao, { obrigatorio: false, max: 2000 });
    const meta = v.inteiro('meta', dto?.meta, { min: 100, max: 10_000_000_00 });
    const dataFim = v.data('dataEncerramento', dto?.dataEncerramento, { obrigatorio: false, futura: true });
    v.validar();

    const vaquinha = await this.vaquinhaRepository.criar({
      titulo: titulo!,
      descricao,
      metaValor: meta!,
      dataInicio: new Date(),
      dataFim,
    });
    return this.detalhar(vaquinha);
  }

  async atualizar(id: number, dto: AtualizarVaquinhaDTO): Promise<VaquinhaDetalheResponse> {
    await this.obter(id);

    const v = new Validador();
    const titulo = v.texto('titulo', dto?.titulo, { obrigatorio: false, max: 120 });
    const descricao = v.texto('descricao', dto?.descricao, { obrigatorio: false, max: 2000 });
    const dataFim = v.data('dataEncerramento', dto?.dataEncerramento, { obrigatorio: false, futura: true });
    let status: StatusVaquinha | undefined;
    if (dto?.status !== undefined) {
      if (!STATUS_VAQUINHA.includes(dto.status)) {
        v.falhar('status', `Deve ser um de: ${STATUS_VAQUINHA.join(', ')}.`);
      } else {
        status = dto.status;
      }
    }
    v.validar();

    const atualizada = await this.vaquinhaRepository.atualizar(id, { titulo, descricao, dataFim, status });
    if (!atualizada) throw this.naoEncontrada();

    // Vaquinha que deixou de receber doações: pedidos pendentes só expiram pelo prazo do PIX (ou cancelamento).
    return this.detalhar(atualizada);
  }

  async excluir(id: number): Promise<void> {
    await this.obter(id);
    await this.encerramento.expirarPendentes();
    if (await this.pedidoRepository.existePedidoPagoDaCampanha('vaquinha', id)) {
      throw new AppError(
        'Não é possível excluir: existem doações pagas. Encerre a vaquinha em vez de excluir.',
        409,
        'CAMPANHA_COM_PEDIDOS_PAGOS'
      );
    }
    if (await this.pedidoRepository.existePedidoPendenteDaCampanha('vaquinha', id)) {
      throw new AppError('Não é possível excluir: existem doações aguardando pagamento.', 409, 'CAMPANHA_COM_PEDIDOS_PENDENTES');
    }
    await this.vaquinhaRepository.excluir(id);
  }

  // ---------------------------- Internos ----------------------------
  private async obter(id: number): Promise<Vaquinha> {
    const vaquinha = await this.vaquinhaRepository.buscarPorId(id);
    if (!vaquinha) throw this.naoEncontrada();
    return vaquinha;
  }

  private naoEncontrada(): AppError {
    return new AppError('Vaquinha não encontrada.', 404, 'VAQUINHA_NAO_ENCONTRADA');
  }

  private resumir(v: Vaquinha): VaquinhaResumoResponse {
    return { id: v.id, titulo: v.titulo, meta: v.metaValor, arrecadado: v.valorArrecadado, status: v.status };
  }

  private async detalhar(v: Vaquinha): Promise<VaquinhaDetalheResponse> {
    const percentual = calcularPercentual(v.valorArrecadado, v.metaValor);
    const falta = Math.max(0, v.metaValor - v.valorArrecadado);
    return {
      ...this.resumir(v),
      descricao: v.descricao,
      falta,
      percentual,
      marcos: MARCOS.map((p) => ({ percentual: p, atingido: percentual >= p })),
      mensagem: percentual >= 100 ? 'Meta atingida! Obrigado a todos os apoiadores.' : `Já alcançamos ${percentual}% da meta.`,
      totalApoiadores: await this.doacaoRepository.contarApoiadores(v.id),
      dataEncerramento: v.dataFim,
      valoresSugeridos: LIMITES.VALORES_SUGERIDOS_DOACAO_CENTAVOS,
    };
  }
}
