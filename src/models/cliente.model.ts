export interface Cliente {
  id: number;
  nome: string;
  telefone?: string;
  cpf?: string;
  email?: string;
  dataCriacao: Date;
}
