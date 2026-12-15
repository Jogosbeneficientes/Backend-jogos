import { CartelaBingo as CartelaPrisma } from '@prisma/client';
import { prisma, Db } from '../config/database';
import { CartelaBingo, StatusCartela } from '../models/bingo.model';

export class CartelaBingoRepository {
  private mapearParaDominio(c: CartelaPrisma): CartelaBingo {
    return {
      id: c.id,
      bingoId: c.bingoId,
      usuarioId: c.usuarioId ?? undefined,
      numeros: c.numeros,
      status: c.status as StatusCartela,
      criadoEm: c.criadoEm,
    };
  }

  async criarVarias(bingoId: number, cartelas: number[][], tx?: Db): Promise<void> {
    await (tx ?? prisma).cartelaBingo.createMany({
      data: cartelas.map((numeros) => ({ bingoId, numeros, status: StatusCartela.DISPONIVEL })),
    });
  }

  async listarPorBingo(bingoId: number, status?: StatusCartela): Promise<CartelaBingo[]> {
    const cartelas = await prisma.cartelaBingo.findMany({
      where: { bingoId, ...(status ? { status } : {}) },
      orderBy: { id: 'asc' },
    });
    return cartelas.map((c) => this.mapearParaDominio(c));
  }

  async buscarPorIds(bingoId: number, ids: number[], tx?: Db): Promise<CartelaBingo[]> {
    const cartelas = await (tx ?? prisma).cartelaBingo.findMany({ where: { bingoId, id: { in: ids } } });
    return cartelas.map((c) => this.mapearParaDominio(c));
  }

  /** Reserva atômica (UPDATE condicional): só pega cartelas ainda disponíveis. */
  async reservar(bingoId: number, ids: number[], usuarioId: number, tx: Db): Promise<number> {
    const resultado = await tx.cartelaBingo.updateMany({
      where: { bingoId, id: { in: ids }, status: StatusCartela.DISPONIVEL },
      data: { status: StatusCartela.RESERVADA, usuarioId },
    });
    return resultado.count;
  }

  async liberar(bingoId: number, ids: number[], usuarioId: number, tx: Db): Promise<number> {
    const resultado = await tx.cartelaBingo.updateMany({
      where: { bingoId, id: { in: ids }, status: StatusCartela.RESERVADA, usuarioId },
      data: { status: StatusCartela.DISPONIVEL, usuarioId: null },
    });
    return resultado.count;
  }

  async confirmarVenda(bingoId: number, ids: number[], usuarioId: number, tx: Db): Promise<number> {
    const resultado = await tx.cartelaBingo.updateMany({
      where: { bingoId, id: { in: ids }, status: StatusCartela.RESERVADA, usuarioId },
      data: { status: StatusCartela.VENDIDA },
    });
    return resultado.count;
  }

  async contarDisponiveis(bingoIds: number[]): Promise<Map<number, number>> {
    const mapa = new Map<number, number>();
    bingoIds.forEach((id) => mapa.set(id, 0));
    if (bingoIds.length === 0) return mapa;

    const grupos = await prisma.cartelaBingo.groupBy({
      by: ['bingoId'],
      where: { bingoId: { in: bingoIds }, status: StatusCartela.DISPONIVEL },
      _count: { _all: true },
    });
    grupos.forEach((g) => mapa.set(g.bingoId, g._count._all));
    return mapa;
  }
}
