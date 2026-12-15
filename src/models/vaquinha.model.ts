export const StatusVaquinha = {
  ATIVA: 'ativa',
  ENCERRADA: 'encerrada',
  CANCELADA: 'cancelada',
} as const;
export type StatusVaquinha = (typeof StatusVaquinha)[keyof typeof StatusVaquinha];

export const StatusDoacao = {
  PENDENTE: 'pendente',
  PAGO: 'pago',
  CANCELADO: 'cancelado',
  EXPIRADO: 'expirado',
} as const;
export type StatusDoacao = (typeof StatusDoacao)[keyof typeof StatusDoacao];

export interface Vaquinha {
  id: number;
  titulo: string;
  descricao?: string;
  metaValor: number; // centavos
  valorArrecadado: number; // centavos
  dataInicio: Date;
  dataFim?: Date;
  status: StatusVaquinha;
  criadoEm: Date;
  atualizadoEm: Date;
}

export interface Doacao {
  id: number;
  vaquinhaId: number;
  usuarioId?: number;
  nomeDoadorExibicao?: string;
  valor: number; // centavos
  anonima: boolean;
  statusPagamento: StatusDoacao;
  dataDoacao: Date;
}
