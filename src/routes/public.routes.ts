import { Router } from 'express';  
import {
  bingoController,
  resumoController,
  rifaController,
  vaquinhaController,
} from '../repositories/container';

export const publicRoutes = Router();

/**
 * @openapi
 * /resumo:
 *   get:
 *     operationId: obterResumo
 *     tags: [Resumo]
 *     summary: Obtém indicadores públicos da plataforma
 *     responses:
 *       '200':
 *         description: Indicadores e campanha em destaque.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Resumo' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /rifas:
 *   get:
 *     operationId: listarRifas
 *     tags: [Rifas]
 *     summary: Lista rifas
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [ativa, encerrada, sorteada, cancelada] }
 *       - $ref: '#/components/parameters/Pagina'
 *       - $ref: '#/components/parameters/Limite'
 *     responses:
 *       '200':
 *         description: Rifas paginadas.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [dados, total]
 *               properties:
 *                 dados: { type: array, items: { $ref: '#/components/schemas/RifaResumo' } }
 *                 total: { type: integer }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /rifas/{id}:
 *   get:
 *     operationId: buscarRifa
 *     tags: [Rifas]
 *     summary: Consulta uma rifa
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '200':
 *         description: Detalhes da rifa.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/RifaDetalhe' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /rifas/{id}/numeros:
 *   get:
 *     operationId: listarNumerosRifa
 *     tags: [Rifas]
 *     summary: Lista os números e seus estados
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '200':
 *         description: Números da rifa.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [numeros]
 *               properties:
 *                 numeros: { type: array, items: { $ref: '#/components/schemas/NumeroRifa' } }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /vaquinhas:
 *   get:
 *     operationId: listarVaquinhas
 *     tags: [Vaquinhas]
 *     summary: Lista vaquinhas
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [ativa, encerrada, cancelada] }
 *       - $ref: '#/components/parameters/Pagina'
 *       - $ref: '#/components/parameters/Limite'
 *     responses:
 *       '200':
 *         description: Vaquinhas paginadas.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [dados, total]
 *               properties:
 *                 dados: { type: array, items: { $ref: '#/components/schemas/VaquinhaResumo' } }
 *                 total: { type: integer }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /vaquinhas/{id}:
 *   get:
 *     operationId: buscarVaquinha
 *     tags: [Vaquinhas]
 *     summary: Consulta detalhes e progresso de uma vaquinha
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '200':
 *         description: Detalhes da vaquinha.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/VaquinhaDetalhe' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /vaquinhas/{id}/apoiadores:
 *   get:
 *     operationId: listarApoiadores
 *     tags: [Vaquinhas]
 *     summary: Lista apoiadores com nomes exibidos conforme a privacidade da doação
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *       - $ref: '#/components/parameters/Pagina'
 *       - $ref: '#/components/parameters/Limite'
 *     responses:
 *       '200':
 *         description: Apoiadores paginados.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [dados, total]
 *               properties:
 *                 dados: { type: array, items: { $ref: '#/components/schemas/Apoiador' } }
 *                 total: { type: integer }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /bingos:
 *   get:
 *     operationId: listarBingos
 *     tags: [Bingos]
 *     summary: Lista bingos
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [em_breve, vendas_abertas, em_andamento, encerrado] }
 *       - $ref: '#/components/parameters/Pagina'
 *       - $ref: '#/components/parameters/Limite'
 *     responses:
 *       '200':
 *         description: Bingos paginados.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [dados, total]
 *               properties:
 *                 dados: { type: array, items: { $ref: '#/components/schemas/BingoResumo' } }
 *                 total: { type: integer }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /bingos/{id}:
 *   get:
 *     operationId: buscarBingo
 *     tags: [Bingos]
 *     summary: Consulta um bingo
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '200':
 *         description: Detalhes do bingo.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/BingoDetalhe' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /bingos/{id}/cartelas:
 *   get:
 *     operationId: listarCartelasBingo
 *     tags: [Bingos]
 *     summary: Lista cartelas sem expor a identidade do comprador
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [disponivel, reservada, vendida] }
 *     responses:
 *       '200':
 *         description: Cartelas do bingo.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [dados]
 *               properties:
 *                 dados: { type: array, items: { $ref: '#/components/schemas/Cartela' } }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /bingos/{id}/sorteio:
 *   get:
 *     operationId: consultarSorteioBingo
 *     tags: [Bingos]
 *     summary: Consulta números sorteados e ganhadores
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '200':
 *         description: Estado atual do sorteio.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [numerosSorteados, ganhadores]
 *               properties:
 *                 numerosSorteados: { type: array, items: { type: integer } }
 *                 ganhadores: { type: array, items: { $ref: '#/components/schemas/GanhadorBingo' } }
 *       default:
 *         $ref: '#/components/responses/Erro'
 */
publicRoutes.get('/resumo', resumoController.obter);

publicRoutes.get('/rifas', rifaController.listar);
publicRoutes.get('/rifas/:id', rifaController.buscarPorId);
publicRoutes.get('/rifas/:id/numeros', rifaController.listarNumeros);

publicRoutes.get('/vaquinhas', vaquinhaController.listar);
publicRoutes.get('/vaquinhas/:id', vaquinhaController.buscarPorId);
publicRoutes.get('/vaquinhas/:id/apoiadores', vaquinhaController.listarApoiadores);

publicRoutes.get('/bingos', bingoController.listar);
publicRoutes.get('/bingos/:id', bingoController.buscarPorId);
publicRoutes.get('/bingos/:id/cartelas', bingoController.listarCartelas);
publicRoutes.get('/bingos/:id/sorteio', bingoController.sorteio);

// Compra sem login: o acesso ao pedido é protegido pelo X-Pedido-Token
/**
 * @openapi
 * /pedidos:
 *   post:
 *     operationId: criarPedido
 *     tags: [Pedidos]
 *     summary: Cria um pedido e gera a cobrança PIX
 *     description: Envie numeros para rifa, cartelaIds para bingo ou valor para vaquinha, conforme o tipo.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CriarPedido' }
 *     responses:
 *       '201':
 *         description: Pedido criado. A resposta inclui o token e, se pendente, os dados PIX.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Pedido' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /pedidos/{id}:
 *   get:
 *     operationId: consultarPedido
 *     tags: [Pedidos]
 *     summary: Consulta um pedido com o token retornado na criação
 *     security:
 *       - PedidoToken: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '200':
 *         description: Estado atual do pedido e do pagamento.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Pedido' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 *   delete:
 *     operationId: cancelarPedido
 *     tags: [Pedidos]
 *     summary: Cancela um pedido pendente com o token retornado na criação
 *     security:
 *       - PedidoToken: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '204':
 *         description: Pedido cancelado ou já encerrado.
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /webhooks/pix:
 *   post:
 *     operationId: receberWebhookPix
 *     tags: [Webhooks]
 *     summary: Recebe eventos de pagamento PIX
 *     description: O Asaas utiliza o header asaas-access-token. O gateway Mock utiliza assinatura HMAC-SHA256. Eventos não relacionados a pagamento são ignorados e reenvios são idempotentes.
 *     security:
 *       - AsaasWebhookToken: []
 *       - PixSignature: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             oneOf:
 *               - type: object
 *                 required: [event, payment]
 *                 properties:
 *                   event: { type: string, example: PAYMENT_RECEIVED }
 *                   payment:
 *                     type: object
 *                     required: [id]
 *                     properties:
 *                       id: { type: string, example: pay_123 }
 *               - type: object
 *                 required: [transacaoId, valor, status]
 *                 properties:
 *                   transacaoId: { type: string }
 *                   valor: { type: integer, description: Valor em centavos. }
 *                   status: { type: string, example: pago }
 *     responses:
 *       '200':
 *         description: Evento recebido ou ignorado por não representar pagamento.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [recebido]
 *               properties:
 *                 recebido: { type: boolean, example: true }
 *       default:
 *         $ref: '#/components/responses/Erro'
 */
