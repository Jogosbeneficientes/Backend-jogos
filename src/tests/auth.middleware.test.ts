import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import { once } from 'node:events';
import { test } from 'node:test';
import { env } from '../config/env';
import { authMiddleware, requireRole } from '../middlewares/auth.middleware';
import { AppError } from '../utils/AppError';

test('admin middleware accepts only signed HS256 tokens with issuer, audience and valid admin claims', async () => {
  const previous = {
    ADMIN_JWT_SECRET: process.env.ADMIN_JWT_SECRET,
    ADMIN_JWT_ISSUER: process.env.ADMIN_JWT_ISSUER,
    ADMIN_JWT_AUDIENCE: process.env.ADMIN_JWT_AUDIENCE,
    JWT_SECRET: process.env.JWT_SECRET,
  };
  const secret = 'admin-jwt-test-secret-at-least-32-bytes';
  process.env.JWT_SECRET = 'separate-order-token-secret-at-least-32-bytes';
  process.env.ADMIN_JWT_SECRET = secret;
  process.env.ADMIN_JWT_ISSUER = 'trusted-admin-issuer';
  process.env.ADMIN_JWT_AUDIENCE = 'jogos-admin-api';
  process.env.ADMIN_JWT_SECRET = process.env.JWT_SECRET;
  assert.throws(() => env.adminJwtSecret, /deve ser diferente de JWT_SECRET/);
  process.env.ADMIN_JWT_SECRET = secret;

  const app = express();
  app.get('/admin', authMiddleware, requireRole(['admin']), (_req, res) => res.status(200).json({ ok: true }));
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(error instanceof AppError ? error.statusCode : 500).end();
  });
  const server = app.listen(0);

  const token = (
    claims: Record<string, unknown>,
    issuer = 'trusted-admin-issuer',
    expiresIn: '5m' | null = '5m',
  ) =>
    jwt.sign(claims, secret, {
      algorithm: 'HS256',
      issuer,
      audience: 'jogos-admin-api',
      ...(expiresIn ? { expiresIn } : {}),
    });

  try {
    await once(server, 'listening');
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/admin`;
    const valid = await fetch(url, { headers: { Authorization: `Bearer ${token({ id: 7, papel: 'admin' })}` } });
    const wrongIssuer = await fetch(url, { headers: { Authorization: `Bearer ${token({ id: 7, papel: 'admin' }, 'other-issuer')}` } });
    const wrongRole = await fetch(url, { headers: { Authorization: `Bearer ${token({ id: 7, papel: 'user' })}` } });
    const invalidId = await fetch(url, { headers: { Authorization: `Bearer ${token({ id: 0, papel: 'admin' })}` } });
    const noExpiry = await fetch(url, { headers: { Authorization: `Bearer ${token({ id: 7, papel: 'admin' }, 'trusted-admin-issuer', null)}` } });

    assert.equal(valid.status, 200);
    assert.equal(wrongIssuer.status, 401);
    assert.equal(wrongRole.status, 401);
    assert.equal(invalidId.status, 401);
    assert.equal(noExpiry.status, 401);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});
