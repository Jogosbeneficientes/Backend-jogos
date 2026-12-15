import { Prisma } from '@prisma/client';
import { prisma, Db } from '../config/database';
import { ItemPedido, Pagamento, Pedido, StatusPagamento, StatusPedido, TipoPedido } from '../models/pedido.model';
import { Paginado, Paginacao } from '../utils/paginacao';
import { centavosParaDecimal, decimalParaCentavos } from '../utils/dinheiro';

type PedidoComRelacoes = Prisma.PedidoGetPayload<{ include: { itens: true; pagamentos: true } }>;

export interface NovoItemPedido {
  tipo: TipoPedido;
  referenciaId: number;
  quantidade: number;
  valorUnitario: number;
  numerosSelecionados: number[];
}

export interface FiltrosPedido {
  tipo?: TipoPedido;
  campanhaId?: number;
  status?: StatusPedido;
  usuarioId?: number;
}

const INCLUDE = { itens: true, pagamentos: true } as const;

export class PedidoRepository {
  private mapearParaDominio(p: PedidoComRelacoes): Pedido {
    return {
      id: p.id,
      usuarioId: p.usuarioId,
      valorTotal: decimalParaCentavos(p.valorTotal),
      status: p.status as StatusPedido,
      itens: p.itens
        .map(
          (i): ItemPedido => ({
            id: i.id,
            pedidoId: i.pedidoId,
            tipo: i.tipo as TipoPedido,
            referenciaId: i.referenciaId,
            quantidade: i.quantidade,
            valorUnitario: decimalParaCentavos(i.valorUnitario),
            numerosSelecionados: i.numerosSelecionados,
          })
        )
        .sort((a, b) => a.id - b.id),
      pagamentos: p.pagamentos
        .map(
          (g): Pagamento => ({
            id: g.id,
            pedidoId: g.pedidoId,
            valor: decimalParaCentavos(g.valor),
            metodo: g.metodo,
            codigoPix: g.codigoPix ?? undefined,
            transacaoId: g.transacaoId ?? undefined,
            status: g.status as StatusPagamento,
            expiraEm: g.expiraEm ?? undefined,
            dataPagamento: g.dataPagamento ?? undefined,
            criadoEm: g.criadoEm,
          })
        )
        .sort((a, b) => a.id - b.id),
      criadoEm: p.criadoEm,
      atualizadoEm: p.atualizadoEm,
    };
  }

  async criar(
    dados: { usuarioId: number; valorTotal: number; itens: NovoItemPedido[] },
    tx: Db
  ): Promise<Pedido> {
    const p = await tx.pedido.create({
      data: {
        usuarioId: dados.usuarioId,
        valorTotal: centavosParaDecimal(dados.valorTotal),
        status: StatusPedido.PENDENTE,
        itens: {
          create: dados.itens.map((i) => ({
            tipo: i.tipo,
            referenciaId: i.referenciaId,
            quantidade: i.quantidade,
            valorUnitario: centavosParaDecimal(i.valorUnitario),
            numerosSelecionados: i.numerosSelecionados,
          })),
        },
      },
      include: INCLUDE,
    });
    return this.mapearParaDominio(p);
  }

  async buscarPorId(id: number, tx?: Db): Promise<Pedido | null> {
    const p = await (tx ?? prisma).pedido.findUnique({ where: { id }, include: INCLUDE });
    return p ? this.mapearParaDominio(p) : null;
  }

  async listar(filtros: FiltrosPedido, paginacao: Paginacao): Promise<Paginado<Pedido>> {
    const where: Prisma.PedidoWhereInput = {
      ...(filtros.status ? { status: filtros.status } : {}),
      ...(filtros.usuarioId ? { usuarioId: filtros.usuarioId } : {}),
      ...(filtros.tipo || filtros.campanhaId
        ? {
            itens: {
              some: {
                ...(filtros.tipo ? { tipo: filtros.tipo } : {}),
                ...(filtros.campanhaId ? { referenciaId: filtros.campanhaId } : {}),
              },
            },
          }
        : {}),
    };

    const [total, pedidos] = await Promise.all([
      prisma.pedido.count({ where }),
      prisma.pedido.findMany({
        where,
        include: INCLUDE,
        orderBy: { criadoEm: 'desc' },
        skip: paginacao.skip,
        take: paginacao.limite,
      }),
    ]);
    return { dados: pedidos.map((p) => this.mapearParaDominio(p)), total };
  }

  async listarPendentesCriadosAntes(limite: Date, tx?: Db): Promise<Pedido[]> {
    const pedidos = await (tx ?? prisma).pedido.findMany({
      where: { status: StatusPedido.PENDENTE, criadoEm: { lt: limite } },
      include: INCLUDE,
      take: 200,
    });
    return pedidos.map((p) => this.mapearParaDominio(p));
  }

  /**
   * Transição condicional de status (compare-and-set).
   * Só muda se o pedido ainda estiver em um dos status "de"; devolve false caso contrário.
   * É isto que torna cancelamento, expiração e confirmação de pagamento seguros contra corrida.
   */
  async transicionarStatus(id: number, de: StatusPedido[], para: StatusPedido, tx: Db): Promise<boolean> {
    const resultado = await tx.pedido.updateMany({
      where: { id, status: { in: de } },
      data: { status: para },
    });
    return resultado.count === 1;
  }

  async existePedidoPagoDaCampanha(tipo: TipoPedido, campanhaId: number): Promise<boolean> {
    const item = await prisma.itemPedido.findFirst({
      where: { tipo, referenciaId: campanhaId, pedido: { status: StatusPedido.PAGO } },
      select: { id: true },
    });
    return item !== null;
  }

  async existePedidoPendenteDaCampanha(tipo: TipoPedido, campanhaId: number): Promise<boolean> {
    const item = await prisma.itemPedido.findFirst({
      where: { tipo, referenciaId: campanhaId, pedido: { status: StatusPedido.PENDENTE } },
      select: { id: true },
    });
    return item !== null;
  }

  async existePedidoDoParticipante(usuarioId: number): Promise<boolean> {
    const pedido = await prisma.pedido.findFirst({ where: { usuarioId }, select: { id: true } });
    return pedido !== null;
  }
}
