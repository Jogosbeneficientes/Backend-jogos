export interface CriarClienteDTO {
  nome: string;
  telefone?: string;
  cpf?: string;
  email?: string;
}

export type AtualizarClienteDTO = Partial<CriarClienteDTO>;

export interface ParticipanteDTO {
  nome: string;
  /** e-mail ou telefone */
  contato: string;
  cpf: string;
}
