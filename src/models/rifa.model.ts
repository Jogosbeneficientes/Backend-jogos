export const StatusRifa = {
  ATIVA: 'ativa',
  ENCERRADA: 'encerrada',
  SORTEADA: 'sorteada',
  CANCELADA: 'cancelada',
} as const;
export type StatusRifa = (typeof StatusRifa)[keyof typeof StatusRifa];

export const StatusNumero = {
  DISPONIVEL: 'disponivel',
  RESERVADO: 'reservado',
  VENDIDO: 'vendido',
} as const;
export type StatusNumero = (typeof StatusNumero)[keyof typeof StatusNumero];

/** Valores monetários sempre em centavos. */
export interface Rifa {
  id: number;
  titulo: string;
  descricao?: string;
  premio: string;
  valorNumero: number;
  quantidadeNumeros: number;
  dataSorteio: Date;
  numeroSorteado?: number;
  ganhadorUsuarioId?: number;
  status: StatusRifa;
  criadoEm: Date;
  atualizadoEm: Date;
}

export interface NumeroRifa {
  id: number;
  rifaId: number;
  usuarioId?: number;
  numero: number;
  status: StatusNumero;
  reservadoAte?: Date;
}

export interface ContagemNumeros {
  disponiveis: number;
  vendidos: number;
}
