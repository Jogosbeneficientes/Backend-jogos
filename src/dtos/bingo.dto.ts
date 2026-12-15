import { PremioBingo } from '../utils/bingo-regras';
import { StatusBingo, StatusCartela } from '../models/bingo.model';

export interface CriarBingoDTO {
  titulo: string;
  descricao?: string;
  premio: string;
  dataHora: string;
  precoCartela: number; // centavos
  quantidadeCartelas: number;
  youtubeUrl?: string;
}

export interface AtualizarBingoDTO {
  titulo?: string;
  descricao?: string;
  premio?: string;
  dataHora?: string;
  youtubeUrl?: string;
  status?: StatusBingo;
  aoVivo?: boolean;
}

export interface NumeroSorteadoDTO {
  numero: number;
}

export interface BingoResumoResponse {
  id: number;
  titulo: string;
  dataHora: Date;
  status: StatusBingo;
  precoCartela: number;
  cartelasDisponiveis: number;
}

export interface BingoDetalheResponse extends BingoResumoResponse {
  descricao?: string;
  premio: string;
  transmissao: { aoVivo: boolean; youtubeUrl?: string; inicio: Date };
}

export interface CartelaResponse {
  id: number;
  numeros: number[];
  status: StatusCartela;
}

export interface GanhadorBingoResponse {
  premio: PremioBingo;
  codigoCartela: number;
  nomeExibicao: string;
}

export interface SorteioBingoResponse {
  numerosSorteados: number[];
  ganhadores: GanhadorBingoResponse[];
}
