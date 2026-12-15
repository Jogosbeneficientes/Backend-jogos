export type TipoPedido = 'rifa' | 'bingo' | 'vaquinha';
export const TIPOS_PEDIDO: TipoPedido[] = ['rifa', 'bingo', 'vaquinha'];

export const StatusPedido = {
  PENDENTE: 'pendente',
  PAGO: 'pago',
  EXPIRADO: 'expirado',
  CANCELADO: 'cancelado',
} as const;
export type StatusPedido = (typeof StatusPedido)[keyof typeof StatusPedido];

export const StatusPagamento = {
  PENDENTE: 'pendente',
  PAGO: 'pago',
  EXPIRADO: 'expirado',
  CANCELADO: 'cancelado',
  /** Dinheiro recebido depois que a reserva já tinha sido liberada: exige estorno manual. */
  PAGO_APOS_EXPIRACAO: 'pago_apos_expiracao',
} as const;
export type StatusPagamento = (typeof StatusPagamento)[keyof typeof StatusPagamento];

export interface ItemPedido {
  id: number;
  pedidoId: number;
  tipo: TipoPedido;
  /** id da rifa, do bingo ou da vaquinha. */
  referenciaId: number;
  quantidade: number;
  valorUnitario: number; // centavos
  /**
   * rifa: números escolhidos; bingo: ids das cartelas; vaquinha: [id da doação].
   */
  numerosSelecionados: number[];
}

export interface Pagamento {
  id: number;
  pedidoId: number;
  valor: number; // centavos
  metodo: string;
  codigoPix?: string;
  transacaoId?: string;
  status: StatusPagamento;
  expiraEm?: Date;
  dataPagamento?: Date;
  criadoEm: Date;
}

export interface Pedido {
  id: number;
  /** id do participante (Cliente) que fez o pedido. */
  usuarioId: number;
  valorTotal: number; // centavos
  status: StatusPedido;
  itens: ItemPedido[];
  pagamentos: Pagamento[];
  criadoEm: Date;
  atualizadoEm: Date;
}
