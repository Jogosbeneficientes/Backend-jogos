import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PedidoService } from '../services/pedido.service';
import { PixGatewayError } from '../gateways/pix.gateway';
import { AppError } from '../utils/AppError';
import { StatusPedido } from '../models/pedido.model';

test('Asaas order below R$ 5 is rejected before the order is persisted or charged', async () => {
  const providerOriginal = process.env.PIX_PROVIDER;
  process.env.PIX_PROVIDER = 'asaas';
  let orderPersisted = false;
  let gatewayCalled = false;
  const cliente = { id: 2, nome: 'Pessoa Teste', cpf: '52998224725' };
  const strategy = {
    montar: async () => ({ valorTotal: 100, itens: [] }),
  };
  const service = new PedidoService(
    {
      criar: async () => {
        orderPersisted = true;
        throw new Error('Order should not be persisted.');
      },
    } as never,
    {} as never,
    {} as never,
    { obterOuCriarParticipante: async () => cliente } as never,
    { obter: () => strategy } as never,
    { expirarPendentes: async () => 0 } as never,
    {
      criarCobranca: async () => {
        gatewayCalled = true;
        throw new Error('Asaas should not be called.');
      },
    } as never,
    { executar: async (operation: (tx: never) => Promise<unknown>) => operation({} as never) } as never,
  );

  try {
    await assert.rejects(
      service.criar({
        tipo: 'rifa',
        campanhaId: 1,
        participante: { nome: cliente.nome, contato: 'teste@example.com', cpf: cliente.cpf },
        numeros: [1],
      }),
      (error: unknown) =>
        error instanceof AppError
        && error.statusCode === 422
        && error.codigo === 'VALOR_MINIMO_PIX'
        && /R\$ 5,00/.test(error.message),
    );
    assert.equal(orderPersisted, false);
    assert.equal(gatewayCalled, false);
  } finally {
    if (providerOriginal === undefined) delete process.env.PIX_PROVIDER;
    else process.env.PIX_PROVIDER = providerOriginal;
  }
});

test('order service returns an actionable 503 when Asaas has no receiving Pix key', async () => {
  const providerOriginal = process.env.PIX_PROVIDER;
  process.env.PIX_PROVIDER = 'asaas';
  let pedidoEncerrado = false;
  const cliente = { id: 2, nome: 'Pessoa Teste', cpf: '52998224725' };
  const pedido = {
    id: 10,
    usuarioId: cliente.id,
    valorTotal: 500,
    status: StatusPedido.PENDENTE,
    itens: [],
    pagamentos: [],
    criadoEm: new Date(),
    atualizadoEm: new Date(),
  };
  const strategy = {
    montar: async () => ({ valorTotal: 500, itens: [] }),
  };
  const service = new PedidoService(
    { criar: async () => pedido } as never,
    {} as never,
    { buscarPorId: async () => cliente } as never,
    { obterOuCriarParticipante: async () => cliente } as never,
    { obter: () => strategy } as never,
    {
      expirarPendentes: async () => 0,
      encerrar: async () => {
        pedidoEncerrado = true;
        return true;
      },
    } as never,
    { criarCobranca: async () => { throw new PixGatewayError('Configure uma chave Pix no Asaas.', 'PIX_RECEIVING_KEY_MISSING'); } } as never,
    { executar: async (operation: (tx: never) => Promise<unknown>) => operation({} as never) } as never,
  );

  try {
    await assert.rejects(
      service.criar({
        tipo: 'rifa',
        campanhaId: 1,
        participante: { nome: cliente.nome, contato: 'teste@example.com', cpf: '52998224725' },
        numeros: [1],
      }),
      (error: unknown) =>
        error instanceof AppError
        && error.statusCode === 503
        && error.codigo === 'PIX_CONTA_SEM_CHAVE'
        && /Configure uma chave Pix no Asaas/.test(error.message),
    );
    assert.equal(pedidoEncerrado, true);
  } finally {
    if (providerOriginal === undefined) delete process.env.PIX_PROVIDER;
    else process.env.PIX_PROVIDER = providerOriginal;
  }
});
