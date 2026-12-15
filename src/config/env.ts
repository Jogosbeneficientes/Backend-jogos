/**
 * Variáveis de ambiente lidas de forma preguiçosa (após dotenv.config()).
 */
export const env = {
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
