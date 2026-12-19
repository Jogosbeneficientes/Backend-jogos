import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AsaasPixGateway } from '../gateways/asaas-pix.gateway';
import { PixGatewayError } from '../gateways/pix.gateway';

function resposta(body: unknown, status = 200): Response {
  return new Response(body === undefined ? undefined : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('Asaas cria cobrança PIX dinâmica e devolve o payload emitido pelo provedor', async () => {
  const chamadas: {
    url: string;
    method: string;
    body?: Record<string, unknown>;
    accessToken: string | null;
  }[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) as Record<string, unknown> : undefined;
    const accessToken = new Headers(init?.headers).get('access_token');
    chamadas.push({ url, method, body, accessToken });

    if (url.includes('/customers?email=')) return resposta({ data: [] });
    if (url.endsWith('/customers')) return resposta({ id: 'cus_123' });
    if (url.endsWith('/payments')) return resposta({ id: 'pay_123' });
    if (url.endsWith('/payments/pay_123/pixQrCode')) {
      return resposta({
        payload: '00020101021226850014br.gov.bcb.pix...',
        encodedImage: 'ignored-provider-image',
        expirationDate: '2026-12-16 12:00:00',
      });
    }
    return resposta({ error: 'Unexpected request' }, 500);
  };
  const gateway = new AsaasPixGateway({
    apiKey: 'sandbox-api-key',
    webhookToken: 'webhook-secret',
    apiUrl: 'https://api-sandbox.asaas.com/v3',
    fetchImpl,
  });

  const cobranca = await gateway.criarCobranca({
    pedidoId: 7,
    valor: 2590,
    descricao: 'Rifa #3 - números 4, 8',
    expiraEm: new Date('2026-12-15T20:45:00-03:00'),
    pagador: { nome: 'Pessoa Teste', cpf: '529.982.247-25', email: 'teste@example.com' },
  });

  assert.equal(cobranca.transacaoId, 'pay_123');
  assert.equal(cobranca.copiaECola, '00020101021226850014br.gov.bcb.pix...');
  assert.equal(cobranca.expiraEm.toISOString(), '2026-12-16T15:00:00.000Z');
  const qrBase64 = await gateway.gerarQrCodeBase64(cobranca.copiaECola);
  assert.equal(Buffer.from(qrBase64, 'base64').subarray(1, 4).toString(), 'PNG');
  assert.equal(chamadas.length, 4);
  assert.ok(chamadas.every((chamada) => chamada.accessToken === 'sandbox-api-key'));
  assert.equal(chamadas[0].method, 'GET');
  assert.equal(chamadas[1].method, 'POST');
  assert.deepEqual(chamadas[1].body, {
    name: 'Pessoa Teste',
    cpfCnpj: '52998224725',
    email: 'teste@example.com',
  });
  assert.equal(chamadas[2].body?.customer, 'cus_123');
  assert.equal(chamadas[2].body?.billingType, 'PIX');
  assert.equal(chamadas[2].body?.value, 25.9);
  assert.equal(chamadas[2].body?.externalReference, 'pedido-7');
  assert.ok(String(chamadas[2].body?.dueDate).match(/^\d{4}-\d{2}-\d{2}$/));
  assert.equal(chamadas[3].method, 'GET');
});

test('Asaas inclui detalhes de validação sem expor credenciais ou contato do pagador', async () => {
  let atualizouCpf = false;
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.includes('/customers?email=')) {
      return resposta({ data: [{ id: 'cus_123', email: 'teste@example.com' }] });
    }
    if (url.endsWith('/customers/cus_123')) {
      atualizouCpf = init?.method === 'PUT'
        && JSON.stringify(JSON.parse(String(init.body))) === JSON.stringify({ cpfCnpj: '52998224725' });
      return resposta({ id: 'cus_123' });
    }
    if (url.endsWith('/payments')) {
      return resposta(
        {
          errors: [
            {
              code: 'invalid_value',
              description: 'Valor inválido para teste@example.com; contato 11987654321',
            },
          ],
        },
        400
      );
    }
    return resposta({ errors: [{ code: 'unexpected_request', description: 'Unexpected request' }] }, 500);
  };
  const gateway = new AsaasPixGateway({
    apiKey: 'sandbox-api-key',
    webhookToken: 'webhook-secret',
    apiUrl: 'https://api-sandbox.asaas.com/v3',
    fetchImpl,
  });

  await assert.rejects(
    gateway.criarCobranca({
      pedidoId: 7,
      valor: 200,
      descricao: 'Rifa teste',
      expiraEm: new Date('2026-12-19T12:00:00-03:00'),
      pagador: { nome: 'Pessoa Teste', cpf: '529.982.247-25', email: 'teste@example.com' },
    }),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /HTTP 400/);
      assert.match(error.message, /invalid_value/);
      assert.match(error.message, /Valor inválido/);
      assert.doesNotMatch(error.message, /sandbox-api-key|webhook-secret|teste@example\.com|11987654321/);
      return true;
    }
  );
  assert.equal(atualizouCpf, true);
});

test('Asaas reports a missing receiving Pix key without exposing provider response details', async () => {
  const fetchImpl: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('/customers?email=')) {
      return resposta({ data: [{ id: 'cus_123', email: 'teste@example.com', cpfCnpj: '52998224725' }] });
    }
    if (url.endsWith('/payments')) return resposta({ id: 'pay_123' });
    if (url.endsWith('/pixQrCode')) {
      return resposta({
        errors: [{
          code: 'invalid_action',
          description: 'Você não possui uma chave Pix cadastrada para recebimentos de cobranças via Pix.',
        }],
      }, 400);
    }
    if (url.endsWith('/payments/pay_123')) return resposta({ id: 'pay_123', status: 'DELETED' });
    return resposta({ errors: [{ code: 'unexpected_request', description: 'Unexpected request' }] }, 500);
  };
  const gateway = new AsaasPixGateway({
    apiKey: 'sandbox-api-key',
    webhookToken: 'webhook-secret',
    apiUrl: 'https://api-sandbox.asaas.com/v3',
    fetchImpl,
  });

  await assert.rejects(
    gateway.criarCobranca({
      pedidoId: 7,
      valor: 200,
      descricao: 'Rifa teste',
      expiraEm: new Date('2026-12-19T12:00:00-03:00'),
      pagador: { nome: 'Pessoa Teste', cpf: '52998224725', email: 'teste@example.com' },
    }),
    (error: unknown) => {
      assert.ok(error instanceof PixGatewayError);
      assert.equal(error.code, 'PIX_RECEIVING_KEY_MISSING');
      assert.match(error.message, /chave Pix cadastrada para recebimentos/);
      return true;
    }
  );
});

test('webhook Asaas só gera evento pago depois de consultar o status da cobrança', async () => {
  let consultas = 0;
  const fetchImpl: typeof fetch = async () => {
    consultas++;
    return resposta({ id: 'pay_123', value: 25.9, status: 'RECEIVED' });
  };
  const gateway = new AsaasPixGateway({
    apiKey: 'sandbox-api-key',
    webhookToken: 'webhook-secret',
    apiUrl: 'https://api-sandbox.asaas.com/v3',
    fetchImpl,
  });

  assert.equal(gateway.assinaturaValida(Buffer.from('{}'), 'webhook-secret'), true);
  assert.equal(gateway.assinaturaValida(Buffer.from('{}'), 'wrong-secret'), false);
  assert.deepEqual(
    await gateway.interpretarEvento({
      event: 'PAYMENT_RECEIVED',
      payment: { id: 'pay_123', value: 25.9, status: 'RECEIVED' },
    }),
    { transacaoId: 'pay_123', valor: 2590, pago: true }
  );
  assert.equal(consultas, 1);
});

test('não consulta cobrança para eventos Asaas que não são de pagamento confirmado', async () => {
  const fetchImpl: typeof fetch = async () => {
    throw new Error('Unexpected Asaas API call');
  };
  const gateway = new AsaasPixGateway({
    apiKey: 'sandbox-api-key',
    webhookToken: 'webhook-secret',
    apiUrl: 'https://api-sandbox.asaas.com/v3',
    fetchImpl,
  });

  assert.equal(
    await gateway.interpretarEvento({
      event: 'PAYMENT_CREATED',
      payment: { id: 'pay_123' },
    }),
    null
  );
});

test('cancela no Asaas uma cobrança PIX cujo pedido expirou', async () => {
  let method = '';
  let authorizationToken = '';
  const fetchImpl: typeof fetch = async (_input, init) => {
    method = init?.method ?? '';
    authorizationToken = new Headers(init?.headers).get('access_token') ?? '';
    return resposta({ id: 'pay_123', status: 'DELETED' });
  };
  const gateway = new AsaasPixGateway({
    apiKey: 'sandbox-api-key',
    webhookToken: 'webhook-secret',
    apiUrl: 'https://api-sandbox.asaas.com/v3',
    fetchImpl,
  });

  await gateway.cancelarCobranca('pay_123');
  assert.equal(method, 'DELETE');
  assert.equal(authorizationToken, 'sandbox-api-key');
});
