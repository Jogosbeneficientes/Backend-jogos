import { StatusVaquinha } from '../models/vaquinha.model';

export interface CriarVaquinhaDTO {
  titulo: string;
  descricao?: string;
  meta: number; // centavos
  dataEncerramento?: string;
}

export interface AtualizarVaquinhaDTO {
  titulo?: string;
  descricao?: string;
  dataEncerramento?: string;
  status?: StatusVaquinha;
}

export interface VaquinhaResumoResponse {
  id: number;
  titulo: string;
  meta: number;
  arrecadado: number;
  status: StatusVaquinha;
}

export interface VaquinhaDetalheResponse extends VaquinhaResumoResponse {
  descricao?: string;
  falta: number;
  percentual: number;
  marcos: Array<{ percentual: number; atingido: boolean }>;
  mensagem: string;
  totalApoiadores: number;
  dataEncerramento?: Date;
  valoresSugeridos: number[];
}

export interface ApoiadorResponse {
  nomeExibicao: string;
  valor: number;
  data: Date;
}
