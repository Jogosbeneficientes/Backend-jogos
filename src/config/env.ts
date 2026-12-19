/**
 * Variáveis de ambiente lidas de forma preguiçosa (após dotenv.config()).
 */
export function requireSecret(name: string, value: string | undefined): string {
  if (!value || Buffer.byteLength(value, 'utf8') < 32) {
    throw new Error(`${name} é obrigatório e deve ter pelo menos 32 bytes. Gere um segredo exclusivo para este ambiente.`);
  }
  return value;
}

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
    return requireSecret('JWT_SECRET', process.env.JWT_SECRET);
  },
  get adminJwtSecret(): string {
    const secret = requireSecret('ADMIN_JWT_SECRET', process.env.ADMIN_JWT_SECRET);
    if (process.env.JWT_SECRET && secret === process.env.JWT_SECRET) {
      throw new Error('ADMIN_JWT_SECRET deve ser diferente de JWT_SECRET.');
    }
    return secret;
  },
  get adminJwtIssuer(): string {
    const issuer = process.env.ADMIN_JWT_ISSUER ?? (process.env.NODE_ENV === 'production' ? '' : 'jogos-beneficentes-dev');
    if (!issuer.trim()) throw new Error('ADMIN_JWT_ISSUER é obrigatório em produção.');
    return issuer;
  },
  get adminJwtAudience(): string {
    const audience = process.env.ADMIN_JWT_AUDIENCE ?? (process.env.NODE_ENV === 'production' ? '' : 'jogos-beneficentes-admin');
    if (!audience.trim()) throw new Error('ADMIN_JWT_AUDIENCE é obrigatório em produção.');
    return audience;
  },
  get trustProxyHops(): number {
    const configured = process.env.TRUST_PROXY_HOPS ?? (process.env.NODE_ENV === 'production' ? '1' : '0');
    const hops = Number(configured);
    if (!Number.isSafeInteger(hops) || hops < 0) {
      throw new Error('TRUST_PROXY_HOPS deve ser um inteiro maior ou igual a zero.');
    }
    return hops;
  },
  get pixWebhookSecret(): string {
    return requireSecret('PIX_WEBHOOK_SECRET', process.env.PIX_WEBHOOK_SECRET);
  },
  get pixExpiraMinutos(): number {
    return Number(process.env.PIX_EXPIRA_MINUTOS) || 15;
  },
};

/** Limites comerciais das regras de negócio. */
export const LIMITES = {
  MAX_ITENS_POR_PEDIDO: 50,
  VALOR_MINIMO_COBRANCA_PIX_CENTAVOS: 500,
  VALOR_MINIMO_DOACAO_CENTAVOS: 500, // R$ 5,00
  VALOR_MAXIMO_DOACAO_CENTAVOS: 100_000_00, // R$ 100.000,00
  VALORES_SUGERIDOS_DOACAO_CENTAVOS: [1000, 2500, 5000, 10000],
  MAX_NUMEROS_RIFA: 10_000,
  MAX_CARTELAS_BINGO: 5_000,
  NUMEROS_POR_CARTELA: 15,
  NUMERO_MAXIMO_BINGO: 75,
};
