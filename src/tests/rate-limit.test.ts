import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import { test } from 'node:test';
import { createApiRateLimiter } from '../middlewares/rate-limit.middleware';

test('API rate limiter returns a documented 429 and excludes health checks', async () => {
  const app = express();
  app.use('/api/v1', createApiRateLimiter(2));
  app.get('/api/v1/health', (_req, res) => res.status(200).json({ status: 'online' }));
  app.get('/api/v1/resumo', (_req, res) => res.status(200).json({ ok: true }));
  const server = app.listen(0);

  try {
    await once(server, 'listening');
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const baseUrl = `http://127.0.0.1:${address.port}/api/v1`;

    for (let attempt = 0; attempt < 4; attempt++) {
      assert.equal((await fetch(`${baseUrl}/health`)).status, 200);
    }
    assert.equal((await fetch(`${baseUrl}/resumo`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/resumo`)).status, 200);
    const limited = await fetch(`${baseUrl}/resumo`);
    assert.equal(limited.status, 429);
    assert.deepEqual(await limited.json(), {
      erro: {
        codigo: 'LIMITE_REQUISICOES',
        mensagem: 'Muitas requisições. Aguarde antes de tentar novamente.',
      },
    });
    assert.ok(limited.headers.has('ratelimit'));
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
