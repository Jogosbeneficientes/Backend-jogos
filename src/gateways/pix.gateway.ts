/**
 * Contrato comum ao gateway Asaas e ao mock local de desenvolvimento.
 */
export interface CriarCobrancaPixParams {
  pedidoId: number;
  valor: number; // centavos
  descricao: string;
  expiraEm: Date;
  pagador: {
    nome: string;
    cpf: string;
    email?: string;
    telefone?: string;
  };
}

export interface CobrancaPix {
  transacaoId: string;
  copiaECola: string;
  expiraEm: Date;
}

export class PixGatewayError extends Error {
  constructor(
    message: string,
    readonly code: 'PIX_RECEIVING_KEY_MISSING'
  ) {
    super(message);
    this.name = 'PixGatewayError';
  }
}

/** Evento de webhook já normalizado, independente do formato do provedor. */
export interface EventoPix {
  transacaoId: string;
  valor: number; // centavos
  pago: boolean;
}

export interface PixGateway {
  criarCobranca(params: CriarCobrancaPixParams): Promise<CobrancaPix>;
  cancelarCobranca(transacaoId: string): Promise<void>;
  gerarQrCodeBase64(copiaECola: string): Promise<string>;
  assinaturaValida(corpoBruto: Buffer | undefined, assinatura: string | undefined): boolean;
  interpretarEvento(corpo: unknown): Promise<EventoPix | null>;
}
