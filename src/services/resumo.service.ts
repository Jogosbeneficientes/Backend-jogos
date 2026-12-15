import { ResumoResponse } from '../dtos/pedido.dto';
import { StatusBingo } from '../models/bingo.model';
import { StatusRifa } from '../models/rifa.model';
import { BingoRepository } from '../repositories/bingo.repository';
import { PagamentoRepository } from '../repositories/pagamento.repository';
import { RifaRepository } from '../repositories/rifa.repository';
import { VaquinhaRepository } from '../repositories/vaquinha.repository';
import { calcularPercentual } from './vaquinha.service';

export class ResumoService {
  constructor(
    private rifaRepository: RifaRepository,
    private bingoRepository: BingoRepository,
    private vaquinhaRepository: VaquinhaRepository,
    private pagamentoRepository: PagamentoRepository
  ) {}

  async obter(): Promise<ResumoResponse> {
    const [totalArrecadado, rifasAtivas, bingosAtivos, vaquinhas] = await Promise.all([
      this.pagamentoRepository.totalArrecadado(),
      this.rifaRepository.contarPorStatus(StatusRifa.ATIVA),
      this.bingoRepository.contarPorStatus([StatusBingo.VENDAS_ABERTAS, StatusBingo.EM_ANDAMENTO]),
      this.vaquinhaRepository.listarAtivas(),
    ]);

    // Destaque: a vaquinha ativa mais perto da meta (que ainda não a atingiu, se houver alguma).
    const candidatas = vaquinhas
      .map((v) => ({ id: v.id, titulo: v.titulo, percentual: calcularPercentual(v.valorArrecadado, v.metaValor) }))
      .sort((a, b) => b.percentual - a.percentual);
    const destaque = candidatas.find((c) => c.percentual < 100) ?? candidatas[0] ?? null;

    return { totalArrecadado, rifasAtivas, bingosAtivos, vaquinhasAtivas: vaquinhas.length, destaque };
  }
}
