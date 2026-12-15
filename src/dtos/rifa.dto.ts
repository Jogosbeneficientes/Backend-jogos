import { StatusRifa } from '../models/rifa.model';

export interface CriarRifaDTO {
  titulo: string;
  descricao?: string;
  premio: string;
  precoNumero: number; // centavos
  totalNumeros: number;
  dataSorteio: string;
}

export interface AtualizarRifaDTO {
  titulo?: string;
  descricao?: string;
  premio?: string;
  dataSorteio?: string;
  status?: StatusRifa;
}

export interface SorteioRifaDTO {
  numeroSorteado: number;
}

export interface RifaResumoResponse {
  id: number;
  titulo: string;
  descricao?: string;
  status: StatusRifa;
  precoNumero: number;
  disponiveis: number;
  vendidos: number;
  dataSorteio: Date;
}

export interface RifaDetalheResponse extends RifaResumoResponse {
  premio: string;
  totalNumeros: number;
  numeroSorteado?: number;
}

export interface NumeroRifaResponse {
  numero: number;
  status: 'disponivel' | 'reservado' | 'vendido';
}

export interface SorteioRifaResponse {
  numeroSorteado: number;
  ganhador: { nome: string; contato?: string } | null;
}
