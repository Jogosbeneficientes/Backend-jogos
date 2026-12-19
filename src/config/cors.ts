import 'dotenv/config';
import type { CorsOptions } from 'cors';

const ORIGENS_DESENVOLVIMENTO = [
  'http://localhost:3001',
  'http://127.0.0.1:3001',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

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

  if (configuredOrigins.trim() === '*') {
    if (nodeEnvironment === 'production') {
      throw new Error('CORS_ORIGIN não pode ser "*" em produção; informe origens explícitas.');
    }
    return ['*'];
  }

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

    if (nodeEnvironment === 'production' && url.protocol !== 'https:') {
      throw new Error(`CORS_ORIGIN deve usar HTTPS em produção: ${trimmed}`);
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
      'ngrok-skip-browser-warning',
    ],
    optionsSuccessStatus: 204,
    maxAge: 600,
  };
}

export const corsOptions = createCorsOptions(parseCorsOrigins(process.env.CORS_ORIGIN));
