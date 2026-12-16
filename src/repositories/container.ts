/**
 * Composition Root: único lugar que conhece as classes concretas e liga as dependências
 * (Injeção de Dependência manual, igual ao projeto de referência).
 */
import { TransactionRunner } from '../config/database';
import { env } from '../config/env';
import { AsaasPixGateway } from '../gateways/asaas-pix.gateway';
import { MockPixGateway } from '../gateways/mock-pix.gateway';
import { PixGateway } from '../gateways/pix.gateway';

import { BingoPedidoStrategy } from '../strategies/bingo.strategy';
import { EstrategiasPedido } from '../strategies';
import { RifaPedidoStrategy } from '../strategies/rifa.strategy';
import { VaquinhaPedidoStrategy } from '../strategies/vaquinha.strategy';

import { BingoRepository } from './bingo.repository';
import { CartelaBingoRepository } from './cartela-bingo.repository';
import { ClienteRepository } from './cliente.repository';
import { DoacaoRepository } from './doacao.repository';
import { NumeroRifaRepository } from './numero-rifa.repository';
import { PagamentoRepository } from './pagamento.repository';
import { PedidoRepository } from './pedido.repository';
import { RifaRepository } from './rifa.repository';
import { VaquinhaRepository } from './vaquinha.repository';

import { BingoService } from '../services/bingo.service';
import { ClienteService } from '../services/cliente.service';
import { EncerramentoPedidoService } from '../services/encerramento-pedido.service';
import { PagamentoWebhookService } from '../services/pagamento-webhook.service';
import { PedidoService } from '../services/pedido.service';
import { ResumoService } from '../services/resumo.service';
import { RifaService } from '../services/rifa.service';
import { VaquinhaService } from '../services/vaquinha.service';

import { BingoController } from '../controllers/bingo.controller';
import { ClienteController } from '../controllers/cliente.controller';
import { PedidoController } from '../controllers/pedido.controller';
import { ResumoController } from '../controllers/resumo.controller';
import { RifaController } from '../controllers/rifa.controller';
import { VaquinhaController } from '../controllers/vaquinha.controller';
import { WebhookController } from '../controllers/webhook.controller';

// Infraestrutura
const transacoes = new TransactionRunner();
const pixGateway: PixGateway = 
  env.pixProvider === 'asaas'
    ? new AsaasPixGateway({
        apiKey: env.asaasApiKey,
        webhookToken: env.asaasWebhookToken,
        apiUrl: env.asaasApiUrl,
      })
    : new MockPixGateway();
console.log('PIX_PROVIDER:', env.pixProvider);
console.log('Gateway ativo:', pixGateway.constructor.name);

// Repositórios
const clienteRepository = new ClienteRepository();
const rifaRepository = new RifaRepository();
const numeroRifaRepository = new NumeroRifaRepository();
const bingoRepository = new BingoRepository();
const cartelaRepository = new CartelaBingoRepository();
const vaquinhaRepository = new VaquinhaRepository();
const doacaoRepository = new DoacaoRepository();
const pedidoRepository = new PedidoRepository();
const pagamentoRepository = new PagamentoRepository();

// Estratégias por tipo de campanha (OCP)
const estrategias = new EstrategiasPedido([
  new RifaPedidoStrategy(rifaRepository, numeroRifaRepository),
  new BingoPedidoStrategy(bingoRepository, cartelaRepository),
  new VaquinhaPedidoStrategy(vaquinhaRepository, doacaoRepository),
]);

// Services
export const encerramentoPedidoService = new EncerramentoPedidoService(
  pedidoRepository,
  pagamentoRepository,
  estrategias,
  transacoes,
  pixGateway
);
const clienteService = new ClienteService(clienteRepository, pedidoRepository);
const rifaService = new RifaService(
  rifaRepository,
  numeroRifaRepository,
  pedidoRepository,
  clienteRepository,
  encerramentoPedidoService,
  transacoes
);
const bingoService = new BingoService(
  bingoRepository,
  cartelaRepository,
  pedidoRepository,
  clienteRepository,
  encerramentoPedidoService,
  transacoes
);
const vaquinhaService = new VaquinhaService(
  vaquinhaRepository,
  doacaoRepository,
  pedidoRepository,
  encerramentoPedidoService
);
const pedidoService = new PedidoService(
  pedidoRepository,
  pagamentoRepository,
  clienteRepository,
  clienteService,
  estrategias,
  encerramentoPedidoService,
  pixGateway,
  transacoes
);
const webhookService = new PagamentoWebhookService(
  pagamentoRepository,
  pedidoRepository,
  estrategias,
  pixGateway,
  transacoes
);
const resumoService = new ResumoService(rifaRepository, bingoRepository, vaquinhaRepository, pagamentoRepository);

// Controllers
export const clienteController = new ClienteController(clienteService);
export const rifaController = new RifaController(rifaService);
export const bingoController = new BingoController(bingoService);
export const vaquinhaController = new VaquinhaController(vaquinhaService);
export const pedidoController = new PedidoController(pedidoService);
export const webhookController = new WebhookController(webhookService);
export const resumoController = new ResumoController(resumoService);
