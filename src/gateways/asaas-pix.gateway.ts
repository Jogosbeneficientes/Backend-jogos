import { timingSafeEqual } from 'node:crypto';
import QRCode from 'qrcode';
import { CobrancaPix, CriarCobrancaPixParams, EventoPix, PixGateway, PixGatewayError } from './pix.gateway';

interface AsaasPixGatewayOptions {
  apiKey: string;
  webhookToken: string;
  apiUrl: string;
  fetchImpl?: typeof fetch;
}

interface ApiResponse {
  ok: boolean;
  status: number;
  data: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

function formatarErrosAsaas(data: unknown, segredos: string[]): string {
  if (!isRecord(data) || !Array.isArray(data.errors)) return '';

  return data.errors
    .slice(0, 5)
    .map((erro: unknown) => {
      if (!isRecord(erro)) return '';
      const codigo =
        typeof erro.code === 'string' && /^[a-zA-Z0-9_.-]{1,80}$/.test(erro.code)
          ? erro.code
          : '';
      const descricao =
        typeof erro.description === 'string'
          ? segredos
              .filter(Boolean)
              .reduce((texto, segredo) => texto.split(segredo).join('[redigido]'), erro.description)
              .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[e-mail redigido]')
              .replace(/\+?\d(?:[\s().-]*\d){9,10}/g, '[número redigido]')
              .replace(/[\r\n\t]+/g, ' ')
              .trim()
              .slice(0, 200)
          : '';
      return [codigo, descricao].filter(Boolean).join(': ');
    })
    .filter(Boolean)
    .join('; ');
}

function contaSemChavePix(data: unknown): boolean {
  if (!isRecord(data) || !Array.isArray(data.errors)) return false;
  return data.errors.some(
    (erro: unknown) =>
      isRecord(erro) &&
      erro.code === 'invalid_action' &&
      typeof erro.description === 'string' &&
      /chave pix.*cadastrada/i.test(erro.description) &&
      /recebimentos.*pix/i.test(erro.description)
  );
}

function lerDataExpiracao(valor: unknown): Date {
  if (typeof valor !== 'string' || !valor) {
    throw new Error('Asaas não retornou a expiração do QR Code PIX.');
  }

  const iso = valor.includes('T') ? valor : valor.replace(' ', 'T');
  // O Asaas retorna a expiração sem fuso no horário local de Brasília.
  const comFuso = /(?:Z|[+-]\d{2}:\d{2})$/i.test(iso) ? iso : `${iso}-03:00`;
  const data = new Date(comFuso);
  if (Number.isNaN(data.getTime())) {
    throw new Error('Asaas retornou uma expiração de QR Code PIX inválida.');
  }
  return data;
}

export class AsaasPixGateway implements PixGateway {
  private readonly fetchImpl: typeof fetch;
  private readonly apiUrl: string;

  constructor(private readonly options: AsaasPixGatewayOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.apiUrl = options.apiUrl.replace(/\/+$/, '');
  }

  async criarCobranca(params: CriarCobrancaPixParams): Promise<CobrancaPix> {
    const clienteId = await this.obterOuCriarCliente(params.pagador);

    const vencimento = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(params.expiraEm);
    const cobrancaResponse = await this.request('POST', '/payments', {
      customer: clienteId,
      billingType: 'PIX',
      value: Number((params.valor / 100).toFixed(2)),
      dueDate: vencimento,
      description: params.descricao,
      externalReference: `pedido-${params.pedidoId}`,
    });
    this.exigirSucesso(cobrancaResponse, 'criar cobrança PIX');

    const transacaoId = isRecord(cobrancaResponse.data) ? cobrancaResponse.data.id : undefined;
    if (typeof transacaoId !== 'string' || !transacaoId) {
      throw new Error('Asaas não retornou o identificador da cobrança PIX.');
    }

    const qrResponse = await this.request(
      'GET',
      `/payments/${encodeURIComponent(transacaoId)}/pixQrCode`
    );
    if (!qrResponse.ok) {
      await this.cancelarCobranca(transacaoId);
      this.exigirSucesso(qrResponse, 'obter QR Code PIX');
    }

    const payload = isRecord(qrResponse.data) ? qrResponse.data.payload : undefined;
    if (typeof payload !== 'string' || !payload) {
      await this.cancelarCobranca(transacaoId);
      throw new Error('Asaas não retornou o código PIX copia e cola.');
    }
    const expiraEm = lerDataExpiracao(
      isRecord(qrResponse.data) ? qrResponse.data.expirationDate : undefined
    );

    return { transacaoId, copiaECola: payload, expiraEm };
  }

  async cancelarCobranca(transacaoId: string): Promise<void> {
    const path = `/payments/${encodeURIComponent(transacaoId)}`;
    const cancelamento = await this.request('DELETE', path);
    if (cancelamento.ok) return;

    const consulta = await this.request('GET', path);
    if (consulta.ok && isRecord(consulta.data)) {
      const status = consulta.data.status;
      if (status === 'DELETED' || status === 'CANCELED') return;
    }
    this.exigirSucesso(cancelamento, 'cancelar cobrança PIX');
  }

  async gerarQrCodeBase64(copiaECola: string): Promise<string> {
    const dataUrl = await QRCode.toDataURL(copiaECola, { margin: 1, width: 320 });
    return dataUrl.replace(/^data:image\/png;base64,/, '');
  }

  assinaturaValida(_corpoBruto: Buffer | undefined, assinatura: string | undefined): boolean {
    if (!assinatura || !this.options.webhookToken) return false;
    const recebida = Buffer.from(assinatura);
    const esperada = Buffer.from(this.options.webhookToken);
    return recebida.length === esperada.length && timingSafeEqual(recebida, esperada);
  }

  async interpretarEvento(corpo: unknown): Promise<EventoPix | null> {
    if (!isRecord(corpo) || !isRecord(corpo.payment)) return null;

    const evento = corpo.event;
    const paymentId = corpo.payment.id;
      if (
        typeof paymentId !== 'string' ||
        !paymentId.trim() ||
        typeof evento !== 'string' ||
        !evento.trim() ||
        (evento !== 'PAYMENT_CONFIRMED' && evento !== 'PAYMENT_RECEIVED')
      ) {
        return null;
      }

    const resposta = await this.request('GET', `/payments/${encodeURIComponent(paymentId)}`);
    this.exigirSucesso(resposta, 'confirmar pagamento PIX');
    if (!isRecord(resposta.data)) {
      throw new Error('Asaas retornou uma cobrança PIX inválida.');
    }

    const pagamento = resposta.data;
    const valor = pagamento.value;
    if (
      pagamento.id !== paymentId ||
      typeof valor !== 'number' ||
      !Number.isFinite(valor) ||
      valor <= 0
    ) {
      throw new Error('Asaas retornou dados inválidos para a cobrança PIX.');
    }

    return {
      transacaoId: paymentId,
      valor: Math.round(valor * 100),
      pago: pagamento.status === 'CONFIRMED' || pagamento.status === 'RECEIVED',
    };
  }

  private async request(method: string, path: string, body?: unknown): Promise<ApiResponse> {
    const response = await this.fetchImpl(`${this.apiUrl}${path}`, {
      method,
      headers: {
        access_token: this.options.apiKey,
        'Content-Type': 'application/json',
        'User-Agent': 'BackendJogosBeneficentes/1.0',
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(15_000),
    });

    const responseText = await response.text();
    let data: unknown;
    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        if (response.ok) throw new Error('Asaas retornou uma resposta JSON inválida.');
      }
    }

    return { ok: response.ok, status: response.status, data };
  }

  private async obterOuCriarCliente(pagador: CriarCobrancaPixParams['pagador']): Promise<string> {
    if (pagador.email) {
      const consulta = await this.request(
        'GET',
        `/customers?email=${encodeURIComponent(pagador.email)}`
      );
      this.exigirSucesso(consulta, 'consultar cliente');

      if (isRecord(consulta.data) && Array.isArray(consulta.data.data)) {
        const existente = consulta.data.data.find(
          (cliente: unknown) =>
            isRecord(cliente) &&
            cliente.email === pagador.email &&
            typeof cliente.id === 'string'
        );
        if (isRecord(existente) && typeof existente.id === 'string') {
          const cpfExistente = typeof existente.cpfCnpj === 'string'
            ? somenteDigitos(existente.cpfCnpj)
            : '';
          const cpfInformado = somenteDigitos(pagador.cpf);
          if (cpfExistente && cpfExistente !== cpfInformado) {
            throw new Error('O cliente já cadastrado no Asaas possui CPF diferente do informado.');
          }
          if (!cpfExistente) {
            const atualizacao = await this.request(
              'PUT',
              `/customers/${encodeURIComponent(existente.id)}`,
              { cpfCnpj: cpfInformado }
            );
            this.exigirSucesso(atualizacao, 'atualizar CPF do cliente');
          }
          return existente.id;
        }
      }
    }

    const resposta = await this.request('POST', '/customers', {
      name: pagador.nome,
      cpfCnpj: somenteDigitos(pagador.cpf),
      ...(pagador.email ? { email: pagador.email } : {}),
      ...(pagador.telefone ? { mobilePhone: pagador.telefone } : {}),
    });
    this.exigirSucesso(resposta, 'criar cliente');

    const clienteId = isRecord(resposta.data) ? resposta.data.id : undefined;
    if (typeof clienteId !== 'string' || !clienteId) {
      throw new Error('Asaas não retornou o identificador do cliente.');
    }
    return clienteId;
  }

  private exigirSucesso(response: ApiResponse, operacao: string): void {
    if (!response.ok) {
      if (contaSemChavePix(response.data)) {
        throw new PixGatewayError(
          'A conta Asaas ainda não tem uma chave Pix cadastrada para recebimentos. Cadastre uma chave Pix no painel da conta e tente novamente.',
          'PIX_RECEIVING_KEY_MISSING'
        );
      }
      const detalhes = formatarErrosAsaas(response.data, [
        this.options.apiKey,
        this.options.webhookToken,
      ]);
      throw new Error(
        `Falha ao ${operacao} no Asaas (HTTP ${response.status})${detalhes ? `: ${detalhes}` : '.'}`
      );
    }
  }
}
