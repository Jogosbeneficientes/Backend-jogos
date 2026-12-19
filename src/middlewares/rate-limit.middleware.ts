import { rateLimit } from 'express-rate-limit';
import type { Response } from 'express';

const WINDOW_MS = 15 * 60 * 1000;

function rateLimitResponse(res: Response): void {
  res.status(429).json({
    erro: {
      codigo: 'LIMITE_REQUISICOES',
      mensagem: 'Muitas requisições. Aguarde antes de tentar novamente.',
    },
  });
}

export function createApiRateLimiter(limit = 600) {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: (req) => req.path === '/health',
    handler: (_req, res) => rateLimitResponse(res),
  });
}

export function createOrderRateLimiter(limit = 10) {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => rateLimitResponse(res),
  });
}

export const apiRateLimiter = createApiRateLimiter();
export const orderRateLimiter = createOrderRateLimiter();
