import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'crypto';
import { avaliarCartela, gerarCartela, gerarCartelasUnicas } from '../utils/bingo-regras';
import { cpfValido, emailValido, telefoneValido } from '../utils/documentos';
import { nomeParaExibicao } from '../utils/nome-exibicao';
import { lerPaginacao } from '../utils/paginacao';
import { Validador } from '../utils/validador';
import { AppError } from '../utils/AppError';
import { centavosParaDecimal, decimalParaCentavos } from '../utils/dinheiro';
import { MockPixGateway } from '../gateways/mock-pix.gateway';

test('cartela de bingo tem 15 números únicos, por coluna dentro da faixa B-I-N-G-O', () => {
  for (let k = 0; k < 200; k++) {
    const c = gerarCartela();
    assert.equal(c.length, 15);
    assert.equal(new Set(c).size, 15);
    c.forEach((n, i) => {
      const coluna = i % 5;
      assert.ok(n >= coluna * 15 + 1 && n <= coluna * 15 + 15, `número ${n} fora da faixa da coluna ${coluna}`);
    });
  }
});

test('gera cartelas distintas entre si', () => {
  const cartelas = gerarCartelasUnicas(500);
  assert.equal(new Set(cartelas.map((c) => c.join('-'))).size, 500);
});

test('avaliarCartela: quadra, linha e cartela cheia', () => {
  const cartela = [1, 16, 31, 46, 61, 2, 17, 32, 47, 62, 3, 18, 33, 48, 63];
  assert.equal(avaliarCartela(cartela, []), null);
  assert.equal(avaliarCartela(cartela, [1, 16, 31]), null);
  assert.equal(avaliarCartela(cartela, [1, 16, 31, 46]), 'quadra');
  assert.equal(avaliarCartela(cartela, [1, 16, 31, 46, 61]), 'linha');
  // 4 de cada linha espalhados ainda é só quadra
  assert.equal(avaliarCartela(cartela, [1, 16, 31, 46, 2, 17, 32, 47]), 'quadra');
  assert.equal(avaliarCartela(cartela, cartela), 'cartela_cheia');
  assert.equal(avaliarCartela([1, 2, 3], [1, 2, 3]), null);
});

test('validações de documentos', () => {
  assert.equal(cpfValido('529.982.247-25'), true);
  assert.equal(cpfValido('111.111.111-11'), false);
  assert.equal(cpfValido('529.982.247-24'), false);
  assert.equal(emailValido('maria@exemplo.com'), true);
  assert.equal(emailValido('maria@'), false);
  assert.equal(telefoneValido('(83) 99999-0000'), true);
  assert.equal(telefoneValido('9999-0000'), false);
});

test('nome de exibição é mascarado (LGPD)', () => {
  assert.equal(nomeParaExibicao('Maria Aparecida da Silva'), 'Maria S.');
  assert.equal(nomeParaExibicao('Joao'), 'Joao');
  assert.equal(nomeParaExibicao('   '), 'Participante');
});

test('paginação limita e normaliza', () => {
  assert.deepEqual(lerPaginacao({}), { pagina: 1, limite: 20, skip: 0 });
  assert.deepEqual(lerPaginacao({ pagina: '3', limite: '10' }), { pagina: 3, limite: 10, skip: 20 });
  assert.equal(lerPaginacao({ limite: '9999' }).limite, 100);
  assert.equal(lerPaginacao({ pagina: '-4' }).pagina, 1);
});

test('Validador acumula erros por campo e lança AppError 400 VALIDACAO', () => {
  const v = new Validador();
  v.texto('titulo', '');
  v.inteiro('preco', 1.5);
  v.inteiro('qtd', 10, { max: 5 });
  v.listaInteiros('numeros', [1, 1], { min: 1, max: 10, tamanhoMax: 5 });
  assert.throws(
    () => v.validar(),
    (e: unknown) =>
      e instanceof AppError &&
      e.statusCode === 400 &&
      e.codigo === 'VALIDACAO' &&
      Object.keys(e.campos ?? {}).sort().join() === 'numeros,preco,qtd,titulo'
  );
});

test('Validador rejeita data passada quando deve ser futura e aceita ISO futura', () => {
  const v = new Validador();
  assert.equal(v.data('d', '2000-01-01T00:00:00Z', { futura: true }), undefined);
  assert.equal(v.data('ok', new Date(Date.now() + 86_400_000).toISOString(), { futura: true }) instanceof Date, true);
  assert.throws(() => v.validar());
});

test('dinheiro: conversão centavos <-> Decimal sem erro de ponto flutuante', () => {
  assert.equal(decimalParaCentavos(centavosParaDecimal(1999)), 1999);
  assert.equal(decimalParaCentavos('0.30'), 30);
  assert.equal(decimalParaCentavos('1234.56'), 123456);
  assert.equal(centavosParaDecimal(1000).toString(), '10');
});

test('webhook PIX: assinatura HMAC do corpo bruto', async () => {
  const segredoTeste = 'segredo-webhook-de-teste-com-32-bytes';
  process.env.PIX_WEBHOOK_SECRET = segredoTeste;
  const gateway = new MockPixGateway();
  const corpo = Buffer.from(JSON.stringify({ transacaoId: 'abc', valor: 2000, status: 'pago' }));
  const boa = createHmac('sha256', segredoTeste).update(corpo).digest('hex');
  const outra = createHmac('sha256', 'outro').update(corpo).digest('hex');

  assert.equal(gateway.assinaturaValida(corpo, boa), true);
  assert.equal(gateway.assinaturaValida(corpo, outra), false);
  assert.equal(gateway.assinaturaValida(corpo, 'zzzz'), false);
  assert.equal(gateway.assinaturaValida(corpo, undefined), false);
  assert.equal(gateway.assinaturaValida(undefined, boa), false);
  assert.deepEqual(await gateway.interpretarEvento(JSON.parse(corpo.toString())), {
    transacaoId: 'abc',
    valor: 2000,
    pago: true,
  });
  assert.equal(await gateway.interpretarEvento({ foo: 1 }), null);
});

test('gateway mock gera QR Code PNG em base64', async () => {
  const gateway = new MockPixGateway();
  const base64 = await gateway.gerarQrCodeBase64('MOCKPIX|x|1000|pedido-1');
  assert.ok(Buffer.from(base64, 'base64').subarray(1, 4).toString() === 'PNG');
});
