import assert from 'node:assert/strict';
import cors from 'cors';
import express from 'express';
import { once } from 'node:events';
import { test } from 'node:test';
import { createCorsOptions, parseCorsOrigins } from '../config/cors';

test('CORS parses a comma-separated allowlist and normalizes origins', () => {
  assert.deepEqual(
    parseCorsOrigins(' http://localhost:5173/ , https://frontend.example.com '),
    ['http://localhost:5173', 'https://frontend.example.com']
  );
});

test('CORS defaults to local frontend origins and requires an explicit production allowlist', () => {
  assert.deepEqual(parseCorsOrigins(undefined, 'development'), [
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);
  assert.throws(() => parseCorsOrigins(undefined, 'production'), /CORS_ORIGIN/);
});

test('CORS accepts wildcard only as the entire allowlist', () => {
  assert.deepEqual(parseCorsOrigins('*', 'development'), ['*']);
  assert.throws(() => parseCorsOrigins('*', 'production'), /não pode ser "\*" em produção/);
  assert.throws(() => parseCorsOrigins('*,https://frontend.example.com'), /Use "\*" sozinho/);
});

test('CORS rejects non-HTTP origins and origins containing paths', () => {
  assert.throws(() => parseCorsOrigins('file://frontend'), /HTTP\/HTTPS/);
  assert.throws(() => parseCorsOrigins('https://frontend.example.com/app'), /sem caminho/);
});

test('CORS requires HTTPS origins in production', () => {
  assert.deepEqual(parseCorsOrigins('https://frontend.example.com', 'production'), [
    'https://frontend.example.com',
  ]);
  assert.throws(
    () => parseCorsOrigins('http://frontend.example.com', 'production'),
    /HTTPS em produção/
  );
});

test('CORS responds to allowed frontend preflight and withholds headers from other origins', async () => {
  const app = express();
  app.use(cors(createCorsOptions(parseCorsOrigins(undefined, 'development'))));
  app.get('/health', (_req, res) => res.status(200).json({ status: 'online' }));
  const server = app.listen(0);

  try {
    await once(server, 'listening');
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const preflight = await fetch(`${baseUrl}/health`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers':
          'authorization,x-pedido-token,ngrok-skip-browser-warning,asaas-access-token,x-signature',
      },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.match(preflight.headers.get('access-control-allow-headers') ?? '', /authorization/i);
    assert.match(preflight.headers.get('access-control-allow-headers') ?? '', /x-pedido-token/i);
    assert.match(preflight.headers.get('access-control-allow-headers') ?? '', /ngrok-skip-browser-warning/i);
    assert.doesNotMatch(
      preflight.headers.get('access-control-allow-headers') ?? '',
      /asaas-access-token|x-signature/i
    );

    const nextDevPreflight = await fetch(`${baseUrl}/health`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:3001',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'ngrok-skip-browser-warning',
      },
    });
    assert.equal(nextDevPreflight.status, 204);
    assert.equal(nextDevPreflight.headers.get('access-control-allow-origin'), 'http://localhost:3001');
    assert.match(nextDevPreflight.headers.get('access-control-allow-headers') ?? '', /ngrok-skip-browser-warning/i);

    const disallowed = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://untrusted.example.com' },
    });
    assert.equal(disallowed.status, 200);
    assert.equal(disallowed.headers.get('access-control-allow-origin'), null);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('CORS wildcard allows requests from any browser origin without credentials', async () => {
  const app = express();
  app.use(cors(createCorsOptions(parseCorsOrigins('*', 'development'))));
  app.get('/health', (_req, res) => res.status(200).json({ status: 'online' }));
  const server = app.listen(0);

  try {
    await once(server, 'listening');
    const address = server.address();
    assert.ok(address && typeof address !== 'string');

    const response = await fetch(`http://127.0.0.1:${address.port}/health`, {
      headers: { Origin: 'https://any-frontend.example.com' },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
    assert.equal(response.headers.get('access-control-allow-credentials'), null);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
