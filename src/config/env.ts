/**
 * Variáveis de ambiente lidas de forma preguiçosa (após dotenv.config()).
 */
export const env = {
  get pixProvider(): 'mock' | 'asaas' {
    const provider = process.env.PIX_PROVIDER ?? (process.env.NODE_ENV === 'production' ? 'asaas' : 'mock');
    if (provider !== 'mock' && provider !== 'asaas') {
      throw new Error('PIX_PROVIDER deve ser "mock" ou "asaas".');
    }
    if (process.env.NODE_ENV === 'production' && provider === 'mock') {
      throw new Error('O provedor PIX mock não pode ser usado em produção.');
    }
    return provider;
  },
  get asaasApiKey(): string {
    const apiKey = process.env.ASAAS_API_KEY;
    if (!apiKey) throw new Error('ASAAS_API_KEY é obrigatório quando PIX_PROVIDER=asaas.');
    return apiKey;
  },
  get asaasWebhookToken(): string {
    const token = process.env.ASAAS_WEBHOOK_TOKEN;
    if (!token) throw new Error('ASAAS_WEBHOOK_TOKEN é obrigatório quando PIX_PROVIDER=asaas.');
    return token;
  },
  get asaasApiUrl(): string {
    const apiUrl =
      process.env.ASAAS_API_URL ??
      (process.env.NODE_ENV === 'production'
        ? 'https://api.asaas.com/v3'
        : 'https://api-sandbox.asaas.com/v3');
    const parsedUrl = new URL(apiUrl);
    if (parsedUrl.protocol !== 'https:') {
      throw new Error('ASAAS_API_URL deve usar HTTPS.');
    }
    return apiUrl.replace(/\/+$/, '');
  },
  get jwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('JWT_SECRET é obrigatório em produção.');
      }
      return 'segredo_somente_para_desenvolvimento';
    }
    return secret;
  },
  get pixWebhookSecret(): string {
    const secret = process.env.PIX_WEBHOOK_SECRET;
    if (!secret) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('PIX_WEBHOOK_SECRET é obrigatório em produção.');
      }
      return 'webhook_somente_para_desenvolvimento';
    }
    return secret;
  },
  get pixExpiraMinutos(): number {
    return Number(process.env.PIX_EXPIRA_MINUTOS) || 15;
  },
};

/** Limites comerciais das regras de negócio. */
export const LIMITES = {
  MAX_ITENS_POR_PEDIDO: 50,
  VALOR_MINIMO_DOACAO_CENTAVOS: 500, // R$ 5,00
  VALOR_MAXIMO_DOACAO_CENTAVOS: 100_000_00, // R$ 100.000,00
  VALORES_SUGERIDOS_DOACAO_CENTAVOS: [1000, 2500, 5000, 10000],
  MAX_NUMEROS_RIFA: 10_000,
  MAX_CARTELAS_BINGO: 5_000,
  NUMEROS_POR_CARTELA: 15,
  NUMERO_MAXIMO_BINGO: 75,
};
