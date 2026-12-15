import { Doacao as DoacaoPrisma } from '@prisma/client';
import { prisma, Db } from '../config/database';
import { Doacao, StatusDoacao } from '../models/vaquinha.model';
import { Paginado, Paginacao } from '../utils/paginacao';
import { centavosParaDecimal, decimalParaCentavos } from '../utils/dinheiro';

export interface NovaDoacao {
  vaquinhaId: number;
  usuarioId: number;
  nomeDoadorExibicao?: string;
  valor: number;
  anonima: boolean;
}

export class DoacaoRepository {
  private mapearParaDominio(d: DoacaoPrisma): Doacao {
    return {
      id: d.id,
      vaquinhaId: d.vaquinhaId,
      usuarioId: d.usuarioId ?? undefined,
      nomeDoadorExibicao: d.nomeDoadorExibicao ?? undefined,
      valor: decimalParaCentavos(d.valor),
      anonima: d.anonima,
      statusPagamento: d.statusPagamento as StatusDoacao,
      dataDoacao: d.dataDoacao,
    };
  }

  async criar(dados: NovaDoacao, tx: Db): Promise<Doacao> {
    const d = await tx.doacao.create({
      data: {
        vaquinhaId: dados.vaquinhaId,
        usuarioId: dados.usuarioId,
        nomeDoadorExibicao: dados.nomeDoadorExibicao,
        valor: centavosParaDecimal(dados.valor),
        anonima: dados.anonima,
        statusPagamento: StatusDoacao.PENDENTE,
      },
    });
    return this.mapearParaDominio(d);
  }

  async buscarPorIds(ids: number[], tx: Db): Promise<Doacao[]> {
    const doacoes = await tx.doacao.findMany({ where: { id: { in: ids } } });
    return doacoes.map((d) => this.mapearParaDominio(d));
  }

  /** Muda o status apenas a partir de "pendente"; devolve false se outra requisição já mudou. */
  async atualizarStatusSePendente(ids: number[], novo: StatusDoacao, tx: Db): Promise<number> {
    const resultado = await tx.doacao.updateMany({
      where: { id: { in: ids }, statusPagamento: StatusDoacao.PENDENTE },
      data: { statusPagamento: novo, ...(novo === StatusDoacao.PAGO ? { dataDoacao: new Date() } : {}) },
    });
    return resultado.count;
  }

  /** Apoiadores = doações já pagas. */
  async listarApoiadores(vaquinhaId: number, paginacao: Paginacao): Promise<Paginado<Doacao>> {
    const where = { vaquinhaId, statusPagamento: StatusDoacao.PAGO };
    const [total, doacoes] = await Promise.all([
      prisma.doacao.count({ where }),
      prisma.doacao.findMany({ where, orderBy: { dataDoacao: 'desc' }, skip: paginacao.skip, take: paginacao.limite }),
    ]);
    return { dados: doacoes.map((d) => this.mapearParaDominio(d)), total };
  }

  async contarApoiadores(vaquinhaId: number): Promise<number> {
    return prisma.doacao.count({ where: { vaquinhaId, statusPagamento: StatusDoacao.PAGO } });
  }
}
