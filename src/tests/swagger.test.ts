import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { app } from '../app';

test('Swagger exposes every active API endpoint', async () => {
  const server = app.listen(0);

  try {
    await once(server, 'listening');
    const address = server.address();
    assert.ok(address && typeof address !== 'string');

    const baseUrl = `http://127.0.0.1:${address.port}`;
    const [uiResponse, specResponse] = await Promise.all([
      fetch(`${baseUrl}/api-docs`),
      fetch(`${baseUrl}/api-docs.json`),
    ]);
    const [apiResponse, pixConfigResponse, pedidoResponse, webhookResponse] = await Promise.all([
      fetch(`${baseUrl}/api/v1`),
      fetch(`${baseUrl}/api/v1/pagamentos/configuracao`),
      fetch(`${baseUrl}/api/v1/pedidos/nao-e-um-id`),
      fetch(`${baseUrl}/api/v1/webhooks/pix`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      }),
    ]);

    assert.equal(uiResponse.status, 200);
    assert.match(await uiResponse.text(), /Swagger UI/);
    assert.equal(uiResponse.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(uiResponse.headers.get('content-security-policy'), null);
    assert.equal(specResponse.status, 200);
    assert.equal(apiResponse.status, 200);
    assert.equal(apiResponse.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(apiResponse.headers.get('content-security-policy'));
    assert.equal(pixConfigResponse.status, 200);
    const pixConfig = await pixConfigResponse.json();
    assert.ok(pixConfig.provedor === 'mock' || pixConfig.provedor === 'asaas');
    assert.equal(
      pixConfig.estadoDaConta,
      pixConfig.provedor === 'asaas' ? 'nao_verificada' : 'nao_aplicavel'
    );
    assert.deepEqual(await apiResponse.json(), {
      status: 'online',
      aplicacao: 'Jogos Beneficentes API',
      versao: '1.0.0',
      links: {
        health: '/api/v1/health',
        documentacao: '/api-docs',
      },
    });
    assert.equal(pedidoResponse.status, 400);
    assert.equal(webhookResponse.status, 401);

    const spec = (await specResponse.json()) as {
      servers?: { url: string }[];
      paths?: Record<string, Record<string, unknown>>;
      components?: {
        securitySchemes?: Record<string, unknown>;
        schemas?: Record<string, unknown>;
      };
    };
    assert.equal(spec.servers?.[0]?.url, '/api/v1');

    const expectedOperations = [
      'GET /',
      'GET /health',
      'GET /resumo',
      'GET /rifas',
      'GET /rifas/{id}',
      'GET /rifas/{id}/numeros',
      'GET /vaquinhas',
      'GET /vaquinhas/{id}',
      'GET /vaquinhas/{id}/apoiadores',
      'GET /bingos',
      'GET /bingos/{id}',
      'GET /bingos/{id}/cartelas',
      'GET /bingos/{id}/sorteio',
      'GET /pagamentos/configuracao',
      'POST /pedidos',
      'GET /pedidos/{id}',
      'DELETE /pedidos/{id}',
      'POST /webhooks/pix',
      'POST /admin/rifas',
      'PATCH /admin/rifas/{id}',
      'DELETE /admin/rifas/{id}',
      'POST /admin/rifas/{id}/sorteio',
      'POST /admin/vaquinhas',
      'PATCH /admin/vaquinhas/{id}',
      'DELETE /admin/vaquinhas/{id}',
      'POST /admin/bingos',
      'PATCH /admin/bingos/{id}',
      'DELETE /admin/bingos/{id}',
      'POST /admin/bingos/{id}/numeros-sorteados',
      'GET /admin/pedidos',
      'POST /admin/clientes',
      'GET /admin/clientes',
      'GET /admin/clientes/{id}',
      'PATCH /admin/clientes/{id}',
      'DELETE /admin/clientes/{id}',
    ];
    const actualOperations = Object.entries(spec.paths ?? {})
      .flatMap(([route, operations]) =>
        Object.keys(operations)
          .filter((method) => ['get', 'post', 'patch', 'delete'].includes(method))
          .map((method) => `${method.toUpperCase()} ${route}`)
      )
      .sort();

    assert.deepEqual(actualOperations, expectedOperations.sort());
    assert.deepEqual(
      Object.keys(spec.components?.securitySchemes ?? {}).sort(),
      ['AsaasWebhookToken', 'BearerAdmin', 'PedidoToken', 'PixSignature'].sort()
    );
    assert.ok(spec.components?.schemas?.CriarPedido);
    assert.ok(spec.components?.schemas?.Pedido);
    assert.ok(spec.components?.schemas?.Erro);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
