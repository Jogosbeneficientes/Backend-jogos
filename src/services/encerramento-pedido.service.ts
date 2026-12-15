import { TransactionRunner } from '../config/database';
import { env } from '../config/env';
import { PixGateway } from '../gateways/pix.gateway';
import { Pedido, StatusPagamento, StatusPedido } from '../models/pedido.model';
import { PagamentoRepository } from '../repositories/pagamento.repository';
import { PedidoRepository } from '../repositories/pedido.repository';
import { EstrategiasPedido } from '../strategies';

export type MotivoEncerramento = 'cancelado' | 'expirado';

/**
 * Responsável por devolver ao estoque o que um pedido pendente estava segurando.
 * Usado pelo cancelamento manual, pela expiração do PIX e pelo job periódico.
 */
export class EncerramentoPedidoService {
  constructor(
    private pedidoRepository: PedidoRepository,
    private pagamentoRepository: PagamentoRepository,
    private estrategias: EstrategiasPedido,
    private transacoes: TransactionRunner,
    private pixGateway: PixGateway
  ) {}

  /** Encerra um pedido PENDENTE. Retorna false se outra operação já o tinha mudado (idempotente). */
  async encerrar(pedido: Pedido, motivo: MotivoEncerramento): Promise<boolean> {
    const novoStatus = motivo === 'expirado' ? StatusPedido.EXPIRADO : StatusPedido.CANCELADO;
    const novoStatusPagamento = motivo === 'expirado' ? StatusPagamento.EXPIRADO : StatusPagamento.CANCELADO;

    for (const pagamento of pedido.pagamentos) {
      if (pagamento.status === StatusPagamento.PENDENTE && pagamento.transacaoId) {
        await this.pixGateway.cancelarCobranca(pagamento.transacaoId);
      }
    }

    return this.transacoes.executar(async (tx) => {
      const mudou = await this.pedidoRepository.transicionarStatus(pedido.id, [StatusPedido.PENDENTE], novoStatus, tx);
      if (!mudou) return false;

      await this.pagamentoRepository.transicionarPendentesDoPedido(pedido.id, novoStatusPagamento, tx);
      for (const item of pedido.itens) {
        await this.estrategias.obter(item.tipo).liberar(tx, pedido, item, motivo);
      }
      return true;
    });
  }

  pedidoVenceu(pedido: Pedido, agora = new Date()): boolean {
    const limite = new Date(pedido.criadoEm.getTime() + env.pixExpiraMinutos * 60_000);
    return pedido.status === StatusPedido.PENDENTE && limite <= agora;
  }

  /** Expira todos os pedidos pendentes cujo PIX venceu. Retorna quantos foram expirados. */
  async expirarPendentes(agora = new Date()): Promise<number> {
    const limite = new Date(agora.getTime() - env.pixExpiraMinutos * 60_000);
    const vencidos = await this.pedidoRepository.listarPendentesCriadosAntes(limite);

    let expirados = 0;
    for (const pedido of vencidos) {
      if (await this.encerrar(pedido, 'expirado')) expirados++;
    }
    return expirados;
  }
}
