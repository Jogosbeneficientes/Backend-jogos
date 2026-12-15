import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import QRCode from 'qrcode';
import { env } from '../config/env';
import { CobrancaPix, CriarCobrancaPixParams, EventoPix, PixGateway } from './pix.gateway';

/**
 * Implementação de DESENVOLVIMENTO: não cobra de verdade e o "copia e cola" gerado NÃO é um
 * BR Code válido. Serve para exercitar o fluxo completo (pedido -> PIX -> webhook -> pago).
 *
 * Assinatura do webhook: header "x-signature" = HMAC-SHA256 (hex) do corpo bruto com PIX_WEBHOOK_SECRET.
 * Corpo esperado: { "transacaoId": "...", "valor": 2000, "status": "pago" }
 */
export class MockPixGateway implements PixGateway {
  async criarCobranca(params: CriarCobrancaPixParams): Promise<CobrancaPix> {
    const transacaoId = randomUUID();
    return {
      transacaoId,
      copiaECola: `MOCKPIX|${transacaoId}|${params.valor}|pedido-${params.pedidoId}`,
      expiraEm: params.expiraEm,
    };
  }

  async gerarQrCodeBase64(copiaECola: string): Promise<string> {
    const dataUrl = await QRCode.toDataURL(copiaECola, { margin: 1, width: 320 });
    return dataUrl.replace(/^data:image\/png;base64,/, '');
  }

  async cancelarCobranca(_transacaoId: string): Promise<void> {}

  assinaturaValida(corpoBruto: Buffer | undefined, assinatura: string | undefined): boolean {
    if (!corpoBruto || !assinatura) return false;
    const esperada = createHmac('sha256', env.pixWebhookSecret).update(corpoBruto).digest();
    let recebida: Buffer;
    try {
      recebida = Buffer.from(assinatura, 'hex');
    } catch {
      return false;
    }
    return recebida.length === esperada.length && timingSafeEqual(recebida, esperada);
  }

  async interpretarEvento(corpo: unknown): Promise<EventoPix | null> {
    if (typeof corpo !== 'object' || corpo === null) return null;
    const { transacaoId, valor, status } = corpo as Record<string, unknown>;
    if (typeof transacaoId !== 'string' || typeof valor !== 'number' || typeof status !== 'string') return null;
    return { transacaoId, valor, pago: status === 'pago' };
  }
}
