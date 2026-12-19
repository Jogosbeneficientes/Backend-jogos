import { Rifa as RifaPrisma } from '@prisma/client';
import { prisma, Db } from '../config/database';
import { Rifa, StatusRifa } from '../models/rifa.model';
import { Paginado, Paginacao } from '../utils/paginacao';
import { centavosParaDecimal, decimalParaCentavos } from '../utils/dinheiro';
import { ehErroPrisma } from '../utils/prisma-erros';

export interface NovaRifa {
  titulo: string;
  descricao?: string;
  premio: string;
  valorNumero: number;
  quantidadeNumeros: number;
  dataSorteio: Date;
}

export interface AtualizacaoRifa {
  titulo?: string;
  descricao?: string;
  premio?: string;
  dataSorteio?: Date;
  status?: StatusRifa;
}

export class RifaRepository {
  private mapearParaDominio(r: RifaPrisma): Rifa {
    return {
      id: r.id,
      titulo: r.titulo,
      descricao: r.descricao ?? undefined,
      premio: r.premio,
      valorNumero: decimalParaCentavos(r.valorNumero),
      quantidadeNumeros: r.quantidadeNumeros,
      dataSorteio: r.dataSorteio,
      numeroSorteado: r.numeroSorteado ?? undefined,
      ganhadorUsuarioId: r.ganhadorUsuarioId ?? undefined,
      status: r.status as StatusRifa,
      criadoEm: r.criadoEm,
      atualizadoEm: r.atualizadoEm,
    };
  }

  /** Cria a rifa e já gera todos os números como "disponivel" (mesma transação). */
  async criar(dados: NovaRifa, tx?: Db): Promise<Rifa> {
    if (!tx) {
      return prisma.$transaction((transaction) => this.criar(dados, transaction));
    }

    const db = tx;
    const rifa = await db.rifa.create({
      data: {
        titulo: dados.titulo,
        descricao: dados.descricao,
        premio: dados.premio,
        valorNumero: centavosParaDecimal(dados.valorNumero),
        quantidadeNumeros: dados.quantidadeNumeros,
        dataSorteio: dados.dataSorteio,
        status: StatusRifa.ATIVA,
      },
    });

    await db.numeroRifa.createMany({
      data: Array.from({ length: dados.quantidadeNumeros }, (_, i) => ({
        rifaId: rifa.id,
        numero: i + 1,
        status: 'disponivel',
      })),
    });

    return this.mapearParaDominio(rifa);
  }

  async listar(status: StatusRifa | undefined, paginacao: Paginacao): Promise<Paginado<Rifa>> {
    const where = status ? { status } : {};
    const [total, rifas] = await Promise.all([
      prisma.rifa.count({ where }),
      prisma.rifa.findMany({ where, orderBy: { dataSorteio: 'asc' }, skip: paginacao.skip, take: paginacao.limite }),
    ]);
    return { dados: rifas.map((r) => this.mapearParaDominio(r)), total };
  }

  async buscarPorId(id: number, tx?: Db): Promise<Rifa | null> {
    const r = await (tx ?? prisma).rifa.findUnique({ where: { id } });
    return r ? this.mapearParaDominio(r) : null;
  }

  async atualizar(id: number, dados: AtualizacaoRifa): Promise<Rifa | null> {
    try {
      const r = await prisma.rifa.update({ where: { id }, data: dados });
      return this.mapearParaDominio(r);
    } catch (erro) {
      if (ehErroPrisma(erro, 'P2025')) return null;
      throw erro;
    }
  }

  /** Registra o sorteio só se a rifa ainda não foi sorteada (proteção contra corrida). */
  async registrarSorteio(id: number, numero: number, ganhadorUsuarioId: number | undefined, tx?: Db): Promise<boolean> {
    const resultado = await (tx ?? prisma).rifa.updateMany({
      where: { id, numeroSorteado: null },
      data: { numeroSorteado: numero, ganhadorUsuarioId: ganhadorUsuarioId ?? null, status: StatusRifa.SORTEADA },
    });
    return resultado.count === 1;
  }

  async contarPorStatus(status: StatusRifa): Promise<number> {
    return prisma.rifa.count({ where: { status } });
  }

  async excluir(id: number): Promise<boolean> {
    try {
      await prisma.rifa.delete({ where: { id } });
      return true;
    } catch (erro) {
      if (ehErroPrisma(erro, 'P2025')) return false;
      throw erro;
    }
  }
}
