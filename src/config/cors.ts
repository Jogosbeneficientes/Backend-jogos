import { CorsOptions } from 'cors';

const ORIGENS_DESENVOLVIMENTO = ['http://localhost:5173', 'http://127.0.0.1:5173'];

export function parseCorsOrigins(
  configuredOrigins: string | undefined,
  nodeEnvironment = process.env.NODE_ENV
): string[] {
  if (!configuredOrigins?.trim()) {
    if (nodeEnvironment === 'production') {
      throw new Error('CORS_ORIGIN deve ser configurado em produção.');
    }
    return [...ORIGENS_DESENVOLVIMENTO];
  }

  if (configuredOrigins.trim() === '*') return ['*'];

  const origins = configuredOrigins.split(',').map((value) => {
    const trimmed = value.trim();
    if (!trimmed || trimmed === '*') {
      throw new Error('Use "*" sozinho ou informe origens explícitas separadas por vírgula.');
    }

    let url: URL;
    try {
      url = new URL(trimmed);
    } catch {
      throw new Error(`Origem inválida em CORS_ORIGIN: ${trimmed}`);
    }

    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.origin === 'null' ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    ) {
      throw new Error(`CORS_ORIGIN deve conter somente origens HTTP/HTTPS, sem caminho: ${trimmed}`);
    }

    return url.origin;
  });

  return [...new Set(origins)];
}

export function createCorsOptions(allowedOrigins: readonly string[]): CorsOptions {
  return {
    origin: allowedOrigins.includes('*')
      ? '*'
      : (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Pedido-Token',
      'X-Signature',
      'asaas-access-token',
    ],
    optionsSuccessStatus: 204,
    maxAge: 600,
  };
}

export const corsOptions = createCorsOptions(parseCorsOrigins(process.env.CORS_ORIGIN));
