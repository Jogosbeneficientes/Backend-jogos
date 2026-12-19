import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'crypto';
import { MockPixGateway } from '../gateways/mock-pix.gateway';
import { ItemPedido, Pagamento, Pedido, StatusPagamento, StatusPedido } from '../models/pedido.model';
import { PagamentoWebhookService } from '../services/pagamento-webhook.service';
import { EstrategiasPedido } from '../strategies';
import { EstrategiaPedido } from '../strategies/estrategia-pedido';
import { RifaPedidoStrategy } from '../strategies/rifa.strategy';
import { AppError } from '../utils/AppError';
import { Rifa, StatusRifa } from '../models/rifa.model';

const SEGREDO_TESTE = 'segredo-webhook-de-teste-com-32-bytes';
process.env.PIX_WEBHOOK_SECRET = SEGREDO_TESTE;

// ---- Dublês em memória (os services dependem de classes injetadas, então são fáceis de trocar) ----
const fakeTx = {} as never;

function rifaAtiva(): Rifa {
  return {
    id: 1,
    titulo: 'Rifa',
    premio: 'TV',
    valorNumero: 500,
    quantidadeNumeros: 100,
    dataSorteio: new Date(Date.now() + 86_400_000),
    status: StatusRifa.ATIVA,
    criadoEm: new Date(),
    atualizadoEm: new Date(),
  };
}

test('rifa: preço vem do servidor e reserva conflitante vira 409 NUMERO_INDISPONIVEL', async () => {
  let reservaRetorna = 3;
  const rifaRepo = { buscarPorId: async () => rifaAtiva() } as never;
  const numeroRepo = { reservar: async () => reservaRetorna } as never;
  const estrategia = new RifaPedidoStrategy(rifaRepo, numeroRepo);
  const ctx = {
    tx: fakeTx,
    participante: { id: 9, nome: 'Maria', dataCriacao: new Date() },
    agora: new Date(),
    expiraEm: new Date(Date.now() + 900_000),
    // o front-end tenta mandar "valor" baixo: deve ser ignorado
    dto: { tipo: 'rifa', campanhaId: 1, participante: { nome: 'Maria', contato: 'm@x.com' }, numeros: [8, 5, 20], valor: 1 },
  } as never;

  const resultado = await estrategia.montar(ctx);
  assert.equal(resultado.valorTotal, 1500); // 3 x R$ 5,00
  assert.deepEqual(resultado.itens[0].numerosSelecionados, [5, 8, 20]);

  reservaRetorna = 2; // um dos números já estava ocupado
  await assert.rejects(
    () => estrategia.montar(ctx),
    (e: unknown) => e instanceof AppError && e.statusCode === 409 && e.codigo === 'NUMERO_INDISPONIVEL'
  );
});

test('rifa: número fora do intervalo e rifa encerrada são rejeitados', async () => {
  const rifaRepo = { buscarPorId: async () => rifaAtiva() } as never;
  const numeroRepo = { reservar: async () => 1 } as never;
  const estrategia = new RifaPedidoStrategy(rifaRepo, numeroRepo);
  const base = { tx: fakeTx, participante: { id: 1, nome: 'A', dataCriacao: new Date() }, agora: new Date(), expiraEm: new Date() };

  await assert.rejects(
    () => estrategia.montar({ ...base, dto: { tipo: 'rifa', campanhaId: 1, numeros: [101] } } as never),
    (e: unknown) => e instanceof AppError && e.codigo === 'VALIDACAO'
  );

  const encerrada = { buscarPorId: async () => ({ ...rifaAtiva(), status: StatusRifa.SORTEADA }) } as never;
  await assert.rejects(
    () => new RifaPedidoStrategy(encerrada, numeroRepo).montar({ ...base, dto: { tipo: 'rifa', campanhaId: 1, numeros: [1] } } as never),
    (e: unknown) => e instanceof AppError && e.statusCode === 422 && e.codigo === 'RIFA_ENCERRADA'
  );
});

// ---- Webhook ----
function montarCenario(statusPedido: StatusPedido = StatusPedido.PENDENTE, confirmarFalha = false) {
  const item: ItemPedido = {
    id: 1, pedidoId: 10, tipo: 'rifa', referenciaId: 1, quantidade: 2, valorUnitario: 1000, numerosSelecionados: [1, 2],
  };
  const pagamento: Pagamento = {
    id: 5, pedidoId: 10, valor: 2000, metodo: 'pix', transacaoId: 'tx-1', status: StatusPagamento.PENDENTE, criadoEm: new Date(),
  };
  const pedido: Pedido = {
    id: 10, usuarioId: 3, valorTotal: 2000, status: statusPedido, itens: [item], pagamentos: [pagamento],
    criadoEm: new Date(), atualizadoEm: new Date(),
  };

  const chamadas = { confirmar: 0 };
  const pagamentoRepo = {
    buscarPorTransacaoId: async () => pagamento,
    transicionarStatus: async (_id: number, de: StatusPagamento[], para: StatusPagamento) => {
      if (!de.includes(pagamento.status)) return false;
      pagamento.status = para;
      return true;
    },
  } as never;
  const pedidoRepo = {
    buscarPorId: async () => pedido,
    transicionarStatus: async (_id: number, de: StatusPedido[], para: StatusPedido) => {
      if (!de.includes(pedido.status)) return false;
      pedido.status = para;
      return true;
    },
  } as never;
  const estrategiaFake: EstrategiaPedido = {
    tipo: 'rifa',
    montar: async () => { throw new Error('não usado'); },
    confirmar: async () => {
      chamadas.confirmar++;
      if (confirmarFalha) throw new AppError('perdida', 409, 'RESERVA_PERDIDA');
    },
    liberar: async () => {},
  };
  // Simula o ROLLBACK de uma transação real: se algo lançar erro, o estado volta ao que era antes.
  const transacoesComRollback = {
    executar: async <T>(fn: (tx: never) => Promise<T>) => {
      const antes = { pedido: pedido.status, pagamento: pagamento.status };
      try {
        return await fn(fakeTx);
      } catch (erro) {
        pedido.status = antes.pedido;
        pagamento.status = antes.pagamento;
        throw erro;
      }
    },
  } as never;
  const servico = new PagamentoWebhookService(
    pagamentoRepo, pedidoRepo, new EstrategiasPedido([estrategiaFake]), new MockPixGateway(), transacoesComRollback
  );
  return { servico, pedido, pagamento, chamadas };
}

function evento(valor = 2000, status = 'pago', transacaoId = 'tx-1') {
  const corpo = Buffer.from(JSON.stringify({ transacaoId, valor, status }));
  const assinatura = createHmac('sha256', SEGREDO_TESTE).update(corpo).digest('hex');
  return { corpo, assinatura, json: JSON.parse(corpo.toString()) };
}

test('webhook: assinatura inválida => 401 e nada muda', async () => {
  const { servico, pedido } = montarCenario();
  const e = evento();
  await assert.rejects(
    () => servico.processar(e.corpo, 'deadbeef', e.json),
    (err: unknown) => err instanceof AppError && err.statusCode === 401
  );
  assert.equal(pedido.status, StatusPedido.PENDENTE);
});

test('webhook: pagamento válido marca pago e confirma itens; repetir NÃO duplica o efeito', async () => {
  const { servico, pedido, pagamento, chamadas } = montarCenario();
  const e = evento();
  await servico.processar(e.corpo, e.assinatura, e.json);
  await servico.processar(e.corpo, e.assinatura, e.json);
  await servico.processar(e.corpo, e.assinatura, e.json);

  assert.equal(pedido.status, StatusPedido.PAGO);
  assert.equal(pagamento.status, StatusPagamento.PAGO);
  assert.equal(chamadas.confirmar, 1);
});

test('webhook: valor divergente => 422 e pedido continua pendente', async () => {
  const { servico, pedido } = montarCenario();
  const e = evento(100);
  await assert.rejects(
    () => servico.processar(e.corpo, e.assinatura, e.json),
    (err: unknown) => err instanceof AppError && err.statusCode === 422 && err.codigo === 'VALOR_DIVERGENTE'
  );
  assert.equal(pedido.status, StatusPedido.PENDENTE);
});

test('webhook: pagamento depois que o pedido expirou => pago_apos_expiracao (estorno manual)', async () => {
  const { servico, pagamento, chamadas } = montarCenario(StatusPedido.EXPIRADO);
  pagamento.status = StatusPagamento.EXPIRADO;
  const e = evento();
  await servico.processar(e.corpo, e.assinatura, e.json);
  assert.equal(pagamento.status, StatusPagamento.PAGO_APOS_EXPIRACAO);
  assert.equal(chamadas.confirmar, 0);
});

test('webhook: reserva perdida na confirmação => sinaliza pagamento tardio em vez de dar erro', async () => {
  const { servico, pagamento } = montarCenario(StatusPedido.PENDENTE, true);
  const e = evento();
  await servico.processar(e.corpo, e.assinatura, e.json);
  assert.equal(pagamento.status, StatusPagamento.PAGO_APOS_EXPIRACAO);
});

test('webhook: evento que não é "pago" é ignorado', async () => {
  const { servico, pedido, chamadas } = montarCenario();
  const e = evento(2000, 'criada');
  await servico.processar(e.corpo, e.assinatura, e.json);
  assert.equal(pedido.status, StatusPedido.PENDENTE);
  assert.equal(chamadas.confirmar, 0);
});
