import { NumeroRifa as NumeroRifaPrisma } from '@prisma/client';
import { prisma, Db } from '../config/database';
import { ContagemNumeros, NumeroRifa, StatusNumero } from '../models/rifa.model';

export class NumeroRifaRepository {
  private mapearParaDominio(n: NumeroRifaPrisma, agora: Date): NumeroRifa {
    // Reserva vencida conta como disponível, mesmo antes de o job de limpeza rodar.
    const reservaVencida = n.status === StatusNumero.RESERVADO && n.reservadoAte !== null && n.reservadoAte < agora;
    return {
      id: n.id,
      rifaId: n.rifaId,
      usuarioId: reservaVencida ? undefined : n.usuarioId ?? undefined,
      numero: n.numero,
      status: reservaVencida ? StatusNumero.DISPONIVEL : (n.status as StatusNumero),
      reservadoAte: reservaVencida ? undefined : n.reservadoAte ?? undefined,
    };
  }

  async listarPorRifa(rifaId: number, agora = new Date()): Promise<NumeroRifa[]> {
    const numeros = await prisma.numeroRifa.findMany({ where: { rifaId }, orderBy: { numero: 'asc' } });
    return numeros.map((n) => this.mapearParaDominio(n, agora));
  }

  async buscarPorNumero(rifaId: number, numero: number, tx?: Db): Promise<NumeroRifa | null> {
    const n = await (tx ?? prisma).numeroRifa.findUnique({ where: { rifaId_numero: { rifaId, numero } } });
    return n ? this.mapearParaDominio(n, new Date()) : null;
  }

  /**
   * Reserva ATÔMICA: o UPDATE condicional só atinge linhas ainda livres (ou com reserva vencida).
   * Duas compras simultâneas do mesmo número: a segunda não casa com o WHERE e retorna menos linhas.
   * Retorna quantas linhas foram reservadas; o chamador compara com o total pedido.
   */
  async reservar(
    rifaId: number,
    numeros: number[],
    usuarioId: number,
    reservadoAte: Date,
    agora: Date,
    tx: Db
  ): Promise<number> {
    const resultado = await tx.numeroRifa.updateMany({
      where: {
        rifaId,
        numero: { in: numeros },
        OR: [
          { status: StatusNumero.DISPONIVEL },
          { status: StatusNumero.RESERVADO, reservadoAte: { lt: agora } },
        ],
      },
      data: { status: StatusNumero.RESERVADO, usuarioId, reservadoAte },
    });
    return resultado.count;
  }

  /** Libera apenas reservas deste usuário (nunca a de outra pessoa que reservou depois). */
  async liberar(rifaId: number, numeros: number[], usuarioId: number, tx: Db): Promise<number> {
    const resultado = await tx.numeroRifa.updateMany({
      where: { rifaId, numero: { in: numeros }, status: StatusNumero.RESERVADO, usuarioId },
      data: { status: StatusNumero.DISPONIVEL, usuarioId: null, reservadoAte: null },
    });
    return resultado.count;
  }

  async confirmarVenda(rifaId: number, numeros: number[], usuarioId: number, tx: Db): Promise<number> {
    const resultado = await tx.numeroRifa.updateMany({
      where: { rifaId, numero: { in: numeros }, status: StatusNumero.RESERVADO, usuarioId },
      data: { status: StatusNumero.VENDIDO, reservadoAte: null },
    });
    return resultado.count;
  }

  async contarPorRifa(rifaIds: number[], agora = new Date()): Promise<Map<number, ContagemNumeros>> {
    const mapa = new Map<number, ContagemNumeros>();
    rifaIds.forEach((id) => mapa.set(id, { disponiveis: 0, vendidos: 0 }));
    if (rifaIds.length === 0) return mapa;

    const [vendidos, disponiveis] = await Promise.all([
      prisma.numeroRifa.groupBy({
        by: ['rifaId'],
        where: { rifaId: { in: rifaIds }, status: StatusNumero.VENDIDO },
        _count: { _all: true },
      }),
      prisma.numeroRifa.groupBy({
        by: ['rifaId'],
        where: {
          rifaId: { in: rifaIds },
          OR: [
            { status: StatusNumero.DISPONIVEL },
            { status: StatusNumero.RESERVADO, reservadoAte: { lt: agora } },
          ],
        },
        _count: { _all: true },
      }),
    ]);

    vendidos.forEach((v) => (mapa.get(v.rifaId)!.vendidos = v._count._all));
    disponiveis.forEach((d) => (mapa.get(d.rifaId)!.disponiveis = d._count._all));
    return mapa;
  }
}
