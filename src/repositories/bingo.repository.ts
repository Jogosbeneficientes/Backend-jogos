import { Bingo as BingoPrisma } from '@prisma/client';
import { prisma, Db } from '../config/database';
import { Bingo, StatusBingo } from '../models/bingo.model';
import { Paginado, Paginacao } from '../utils/paginacao';
import { centavosParaDecimal, decimalParaCentavos } from '../utils/dinheiro';
import { ehErroPrisma } from '../utils/prisma-erros';

export interface NovoBingo {
  titulo: string;
  descricao?: string;
  valorCartela: number;
  premio: string;
  dataEvento: Date;
  linkTransmissao?: string;
}

export interface AtualizacaoBingo {
  titulo?: string;
  descricao?: string;
  premio?: string;
  dataEvento?: Date;
  linkTransmissao?: string;
  status?: StatusBingo;
}

export class BingoRepository {
  private mapearParaDominio(b: BingoPrisma): Bingo {
    return {
      id: b.id,
      titulo: b.titulo,
      descricao: b.descricao ?? undefined,
      valorCartela: decimalParaCentavos(b.valorCartela),
      premio: b.premio,
      dataEvento: b.dataEvento,
      linkTransmissao: b.linkTransmissao ?? undefined,
      numerosSorteados: b.numerosSorteados,
      ganhadorUsuarioId: b.ganhadorUsuarioId ?? undefined,
      status: b.status as StatusBingo,
      criadoEm: b.criadoEm,
      atualizadoEm: b.atualizadoEm,
    };
  }

  async criar(dados: NovoBingo, tx?: Db): Promise<Bingo> {
    const b = await (tx ?? prisma).bingo.create({
      data: {
        titulo: dados.titulo,
        descricao: dados.descricao,
        valorCartela: centavosParaDecimal(dados.valorCartela),
        premio: dados.premio,
        dataEvento: dados.dataEvento,
        linkTransmissao: dados.linkTransmissao,
        numerosSorteados: [],
        status: StatusBingo.VENDAS_ABERTAS,
      },
    });
    return this.mapearParaDominio(b);
  }

  async listar(status: StatusBingo | undefined, paginacao: Paginacao): Promise<Paginado<Bingo>> {
    const where = status ? { status } : {};
    const [total, bingos] = await Promise.all([
      prisma.bingo.count({ where }),
      prisma.bingo.findMany({ where, orderBy: { dataEvento: 'asc' }, skip: paginacao.skip, take: paginacao.limite }),
    ]);
    return { dados: bingos.map((b) => this.mapearParaDominio(b)), total };
  }

  async buscarPorId(id: number, tx?: Db): Promise<Bingo | null> {
    const b = await (tx ?? prisma).bingo.findUnique({ where: { id } });
    return b ? this.mapearParaDominio(b) : null;
  }

  async atualizar(id: number, dados: AtualizacaoBingo, tx?: Db): Promise<Bingo | null> {
    try {
      const b = await (tx ?? prisma).bingo.update({ where: { id }, data: dados });
      return this.mapearParaDominio(b);
    } catch (erro) {
      if (ehErroPrisma(erro, 'P2025')) return null;
      throw erro;
    }
  }

  /** Acrescenta o número sorteado de forma atômica; devolve false se ele já tinha saído. */
  async adicionarNumeroSorteado(id: number, numero: number, tx?: Db): Promise<boolean> {
    const resultado = await (tx ?? prisma).bingo.updateMany({
      where: { id, NOT: { numerosSorteados: { has: numero } } },
      data: { numerosSorteados: { push: numero } },
    });
    return resultado.count === 1;
  }

  async registrarGanhador(id: number, ganhadorUsuarioId: number | undefined, tx?: Db): Promise<void> {
    await (tx ?? prisma).bingo.update({
      where: { id },
      data: { ganhadorUsuarioId: ganhadorUsuarioId ?? null, status: StatusBingo.ENCERRADO },
    });
  }

  async contarPorStatus(statuses: StatusBingo[]): Promise<number> {
    return prisma.bingo.count({ where: { status: { in: statuses } } });
  }

  async excluir(id: number): Promise<boolean> {
    try {
      await prisma.bingo.delete({ where: { id } });
      return true;
    } catch (erro) {
      if (ehErroPrisma(erro, 'P2025')) return false;
      throw erro;
    }
  }
}
