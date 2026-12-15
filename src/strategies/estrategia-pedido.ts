import { Db } from '../config/database';
import { CriarPedidoDTO } from '../dtos/pedido.dto';
import { Cliente } from '../models/cliente.model';
import { ItemPedido, Pedido, TipoPedido } from '../models/pedido.model';
import { NovoItemPedido } from '../repositories/pedido.repository';

export interface ContextoMontagem {
  tx: Db;
  dto: CriarPedidoDTO;
  participante: Cliente;
  agora: Date;
  /** Até quando a reserva vale (momento em que o PIX expira). */
  expiraEm: Date;
}

export interface ResultadoMontagem {
  itens: NovoItemPedido[];
  valorTotal: number; // centavos
}

/**
 * Cada tipo de campanha (rifa, bingo, vaquinha) implementa este contrato.
 * O PedidoService não conhece nenhum tipo concreto: para criar um novo jogo basta
 * escrever outra estratégia e registrá-la no container (Open/Closed).
 */
export interface EstrategiaPedido {
  readonly tipo: TipoPedido;

  /** Valida a entrada, calcula o preço NO SERVIDOR e reserva os itens (dentro da transação). */
  montar(contexto: ContextoMontagem): Promise<ResultadoMontagem>;

  /** Pagamento aprovado: transforma a reserva em venda. Lança RESERVA_PERDIDA se não for possível. */
  confirmar(tx: Db, pedido: Pedido, item: ItemPedido): Promise<void>;

  /** Pedido cancelado ou expirado: devolve os itens ao estoque. */
  liberar(tx: Db, pedido: Pedido, item: ItemPedido, motivo: 'cancelado' | 'expirado'): Promise<void>;
}
