import { ParticipanteDTO } from './cliente.dto';
import { StatusPedido, TipoPedido } from '../models/pedido.model';

export interface CriarPedidoDTO {
  tipo: TipoPedido;
  campanhaId: number;
  participante: ParticipanteDTO;
  numeros?: number[]; // rifa
  cartelaIds?: number[]; // bingo
  valor?: number; // vaquinha (centavos)
  anonimo?: boolean; // vaquinha
}

export interface PedidoResponse {
  pedidoId: number;
  tokenPedido?: string;
  status: StatusPedido;
  descricao: string;
  itens: Array<{
    tipo: TipoPedido;
    campanhaId: number;
    quantidade: number;
    valorUnitario: number;
    numeros: number[];
  }>;
  valorTotal: number;
  pix?: { qrCodeBase64: string; copiaECola: string; expiraEm: Date };
  pagoEm?: Date;
}

export interface PedidoAdminResponse extends PedidoResponse {
  participante?: { id: number; nome: string; contato?: string };
  pagamento?: { status: string; valor: number; transacaoId?: string };
}

export interface ResumoResponse {
  totalArrecadado: number;
  rifasAtivas: number;
  bingosAtivos: number;
  vaquinhasAtivas: number;
  destaque: { id: number; titulo: string; percentual: number } | null;
}
