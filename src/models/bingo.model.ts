export const StatusBingo = {
  EM_BREVE: 'em_breve',
  VENDAS_ABERTAS: 'vendas_abertas',
  EM_ANDAMENTO: 'em_andamento',
  ENCERRADO: 'encerrado',
} as const;
export type StatusBingo = (typeof StatusBingo)[keyof typeof StatusBingo];

export const StatusCartela = {
  DISPONIVEL: 'disponivel',
  RESERVADA: 'reservada',
  VENDIDA: 'vendida',
} as const;
export type StatusCartela = (typeof StatusCartela)[keyof typeof StatusCartela];

export interface Bingo {
  id: number;
  titulo: string;
  descricao?: string;
  valorCartela: number; // centavos
  premio: string;
  dataEvento: Date;
  linkTransmissao?: string;
  numerosSorteados: number[];
  ganhadorUsuarioId?: number;
  status: StatusBingo;
  criadoEm: Date;
  atualizadoEm: Date;
}

export interface CartelaBingo {
  id: number;
  bingoId: number;
  usuarioId?: number;
  /** 15 números em ordem de leitura: 3 linhas x 5 colunas (índices 0-4, 5-9, 10-14). */
  numeros: number[];
  status: StatusCartela;
  criadoEm: Date;
}
