/**
 * Contrato do provedor de PIX. O provedor ainda está "A decidir" no documento da API:
 * quando for escolhido (Mercado Pago, Efí, Asaas...), basta criar outra classe que
 * implemente esta interface e trocá-la no container (OCP/DIP). Nada mais muda.
 */
export interface CriarCobrancaPixParams {
  pedidoId: number;
  valor: number; // centavos
  descricao: string;
  expiraEm: Date;
}

export interface CobrancaPix {
  transacaoId: string;
  copiaECola: string;
  expiraEm: Date;
}

/** Evento de webhook já normalizado, independente do formato do provedor. */
export interface EventoPix {
  transacaoId: string;
  valor: number; // centavos
  pago: boolean;
}

export interface PixGateway {
  criarCobranca(params: CriarCobrancaPixParams): Promise<CobrancaPix>;
  gerarQrCodeBase64(copiaECola: string): Promise<string>;
  assinaturaValida(corpoBruto: Buffer | undefined, assinatura: string | undefined): boolean;
  interpretarEvento(corpo: unknown): EventoPix | null;
}
