import { Vaquinha as VaquinhaPrisma } from '@prisma/client';
import { prisma, Db } from '../config/database';
import { StatusVaquinha, Vaquinha } from '../models/vaquinha.model';
import { Paginado, Paginacao } from '../utils/paginacao';
import { centavosParaDecimal, decimalParaCentavos } from '../utils/dinheiro';
import { ehErroPrisma } from '../utils/prisma-erros';

export interface NovaVaquinha {
  titulo: string;
  descricao?: string;
  metaValor: number;
  dataInicio: Date;
  dataFim?: Date;
}

export interface AtualizacaoVaquinha {
  titulo?: string;
  descricao?: string;
  dataFim?: Date;
  status?: StatusVaquinha;
}

export class VaquinhaRepository {
  private mapearParaDominio(v: VaquinhaPrisma): Vaquinha {
    return {
      id: v.id,
      titulo: v.titulo,
      descricao: v.descricao ?? undefined,
      metaValor: decimalParaCentavos(v.metaValor),
      valorArrecadado: decimalParaCentavos(v.valorArrecadado),
      dataInicio: v.dataInicio,
      dataFim: v.dataFim ?? undefined,
      status: v.status as StatusVaquinha,
      criadoEm: v.criadoEm,
      atualizadoEm: v.atualizadoEm,
    };
  }

  async criar(dados: NovaVaquinha): Promise<Vaquinha> {
    const v = await prisma.vaquinha.create({
      data: {
        titulo: dados.titulo,
        descricao: dados.descricao,
        metaValor: centavosParaDecimal(dados.metaValor),
        dataInicio: dados.dataInicio,
        dataFim: dados.dataFim,
        status: StatusVaquinha.ATIVA,
      },
    });
    return this.mapearParaDominio(v);
  }

  async listar(status: StatusVaquinha | undefined, paginacao: Paginacao): Promise<Paginado<Vaquinha>> {
    const where = status ? { status } : {};
    const [total, vaquinhas] = await Promise.all([
      prisma.vaquinha.count({ where }),
      prisma.vaquinha.findMany({ where, orderBy: { criadoEm: 'desc' }, skip: paginacao.skip, take: paginacao.limite }),
    ]);
    return { dados: vaquinhas.map((v) => this.mapearParaDominio(v)), total };
  }

  async listarAtivas(): Promise<Vaquinha[]> {
    const vaquinhas = await prisma.vaquinha.findMany({ where: { status: StatusVaquinha.ATIVA } });
    return vaquinhas.map((v) => this.mapearParaDominio(v));
  }

  async buscarPorId(id: number, tx?: Db): Promise<Vaquinha | null> {
    const v = await (tx ?? prisma).vaquinha.findUnique({ where: { id } });
    return v ? this.mapearParaDominio(v) : null;
  }

  async atualizar(id: number, dados: AtualizacaoVaquinha): Promise<Vaquinha | null> {
    try {
      const v = await prisma.vaquinha.update({ where: { id }, data: dados });
      return this.mapearParaDominio(v);
    } catch (erro) {
      if (ehErroPrisma(erro, 'P2025')) return null;
      throw erro;
    }
  }

  /** Incremento atômico no banco: evita perder atualização quando dois pagamentos chegam juntos. */
  async incrementarArrecadado(id: number, centavos: number, tx: Db): Promise<void> {
    await tx.vaquinha.update({
      where: { id },
      data: { valorArrecadado: { increment: centavosParaDecimal(centavos) } },
    });
  }

  async excluir(id: number): Promise<boolean> {
    try {
      await prisma.vaquinha.delete({ where: { id } });
      return true;
    } catch (erro) {
      if (ehErroPrisma(erro, 'P2025')) return false;
      throw erro;
    }
  }
}
