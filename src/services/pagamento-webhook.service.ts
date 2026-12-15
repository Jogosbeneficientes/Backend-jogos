import { TransactionRunner } from '../config/database';
import { PixGateway } from '../gateways/pix.gateway';
import { StatusPagamento, StatusPedido } from '../models/pedido.model';
import { PagamentoRepository } from '../repositories/pagamento.repository';
import { PedidoRepository } from '../repositories/pedido.repository';
import { EstrategiasPedido } from '../strategies';
import { AppError } from '../utils/AppError';

const CODIGOS_RESERVA_PERDIDA = ['RESERVA_PERDIDA', 'PEDIDO_NAO_PENDENTE'];

export class PagamentoWebhookService {
  constructor(
    private pagamentoRepository: PagamentoRepository,
    private pedidoRepository: PedidoRepository,
    private estrategias: EstrategiasPedido,
    private pixGateway: PixGateway,
    private transacoes: TransactionRunner
  ) {}

  /**
   * Regras (documento da API):
   *  - só o webhook COM ASSINATURA VÁLIDA marca como pago;
   *  - o mesmo webhook pode chegar várias vezes sem duplicar o efeito (idempotência);
   *  - o valor pago precisa bater com o valor cobrado.
   */
  async processar(corpoBruto: Buffer | undefined, assinatura: string | undefined, corpo: unknown): Promise<void> {
    if (!this.pixGateway.assinaturaValida(corpoBruto, assinatura)) {
      throw new AppError('Assinatura do webhook inválida.', 401, 'ASSINATURA_INVALIDA');
    }

    const evento = await this.pixGateway.interpretarEvento(corpo);
    if (!evento) {
      throw new AppError('Evento de webhook em formato inválido.', 400, 'EVENTO_INVALIDO');
    }
    if (!evento.pago) return; // outros eventos (ex.: criada, expirada) não alteram nada aqui

    const pagamento = await this.pagamentoRepository.buscarPorTransacaoId(evento.transacaoId);
    if (!pagamento) {
      // Responde 200 para o provedor não ficar reenviando; fica registrado para investigação.
      console.warn(`Webhook PIX para transação desconhecida: ${evento.transacaoId}`);
      return;
    }

    if (pagamento.status === StatusPagamento.PAGO || pagamento.status === StatusPagamento.PAGO_APOS_EXPIRACAO) {
      return; // reenvio do mesmo webhook: já processado
    }

    if (evento.valor !== pagamento.valor) {
      throw new AppError('Valor pago diverge do valor cobrado.', 422, 'VALOR_DIVERGENTE');
    }

    const pedido = await this.pedidoRepository.buscarPorId(pagamento.pedidoId);
    if (!pedido) {
      throw new AppError('Pedido do pagamento não encontrado.', 404, 'PEDIDO_NAO_ENCONTRADO');
    }

    if (pedido.status !== StatusPedido.PENDENTE) {
      await this.registrarPagamentoTardio(pagamento.id);
      return;
    }

    try {
      await this.transacoes.executar(async (tx) => {
        const pagou = await this.pagamentoRepository.transicionarStatus(
          pagamento.id,
          [StatusPagamento.PENDENTE],
          StatusPagamento.PAGO,
          tx
        );
        if (!pagou) return; // outra requisição concorrente já processou

        const confirmou = await this.pedidoRepository.transicionarStatus(
          pedido.id,
          [StatusPedido.PENDENTE],
          StatusPedido.PAGO,
          tx
        );
        if (!confirmou) {
          throw new AppError('Pedido não está mais pendente.', 409, 'PEDIDO_NAO_PENDENTE');
        }

        for (const item of pedido.itens) {
          await this.estrategias.obter(item.tipo).confirmar(tx, pedido, item);
        }
      });
    } catch (erro) {
      if (erro instanceof AppError && CODIGOS_RESERVA_PERDIDA.includes(erro.codigo)) {
        await this.registrarPagamentoTardio(pagamento.id);
        return;
      }
      throw erro;
    }
  }

  /** O dinheiro entrou, mas os itens já tinham sido liberados: sinaliza para estorno manual. */
  private async registrarPagamentoTardio(pagamentoId: number): Promise<void> {
    await this.transacoes.executar((tx) =>
      this.pagamentoRepository.transicionarStatus(
        pagamentoId,
        [StatusPagamento.PENDENTE, StatusPagamento.EXPIRADO, StatusPagamento.CANCELADO],
        StatusPagamento.PAGO_APOS_EXPIRACAO,
        tx
      )
    );
    console.warn(`ATENÇÃO: pagamento ${pagamentoId} recebido após expiração/cancelamento. Estorno manual necessário.`);
  }
}
