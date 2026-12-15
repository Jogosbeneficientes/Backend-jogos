import { Pagamento as PagamentoPrisma } from '@prisma/client';
import { prisma, Db } from '../config/database';
import { Pagamento, StatusPagamento } from '../models/pedido.model';
import { centavosParaDecimal, decimalParaCentavos } from '../utils/dinheiro';

export interface NovoPagamento {
  pedidoId: number;
  valor: number;
  metodo: string;
  codigoPix?: string;
  transacaoId?: string;
  expiraEm?: Date;
}

export class PagamentoRepository {
  private mapearParaDominio(g: PagamentoPrisma): Pagamento {
    return {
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
    };
  }

  async criar(dados: NovoPagamento, tx?: Db): Promise<Pagamento> {
    const g = await (tx ?? prisma).pagamento.create({
      data: {
        pedidoId: dados.pedidoId,
        valor: centavosParaDecimal(dados.valor),
        metodo: dados.metodo,
        codigoPix: dados.codigoPix,
        transacaoId: dados.transacaoId,
        expiraEm: dados.expiraEm,
        status: StatusPagamento.PENDENTE,
      },
    });
    return this.mapearParaDominio(g);
  }

  async buscarPorTransacaoId(transacaoId: string): Promise<Pagamento | null> {
    const g = await prisma.pagamento.findFirst({ where: { transacaoId } });
    return g ? this.mapearParaDominio(g) : null;
  }

  /** Compare-and-set: só muda se o pagamento ainda estiver em um dos status "de". */
  async transicionarStatus(
    id: number,
    de: StatusPagamento[],
    para: StatusPagamento,
    tx: Db
  ): Promise<boolean> {
    const resultado = await tx.pagamento.updateMany({
      where: { id, status: { in: de } },
      data: { status: para, ...(para === StatusPagamento.PAGO ? { dataPagamento: new Date() } : {}) },
    });
    return resultado.count === 1;
  }

  async transicionarPendentesDoPedido(pedidoId: number, para: StatusPagamento, tx: Db): Promise<void> {
    await tx.pagamento.updateMany({
      where: { pedidoId, status: StatusPagamento.PENDENTE },
      data: { status: para },
    });
  }

  async totalArrecadado(): Promise<number> {
    const soma = await prisma.pagamento.aggregate({
      _sum: { valor: true },
      where: { status: StatusPagamento.PAGO },
    });
    return soma._sum.valor ? decimalParaCentavos(soma._sum.valor) : 0;
  }
}
