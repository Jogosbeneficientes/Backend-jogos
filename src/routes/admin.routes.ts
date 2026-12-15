import { Router } from 'express';
import { authMiddleware, requireRole } from '../middlewares/auth.middleware';
import {
  bingoController,
  clienteController,
  pedidoController,
  rifaController,
  vaquinhaController,
} from '../repositories/container';

export const adminRoutes = Router();

adminRoutes.use(authMiddleware, requireRole(['admin']));

/**
 * @openapi
 * /admin/rifas:
 *   post:
 *     operationId: criarRifa
 *     tags: [Rifas]
 *     summary: Cria uma rifa
 *     security:
 *       - BearerAdmin: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CriarRifa' }
 *     responses:
 *       '201':
 *         description: Rifa criada.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/RifaDetalhe' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /admin/rifas/{id}:
 *   patch:
 *     operationId: atualizarRifa
 *     tags: [Rifas]
 *     summary: Atualiza uma rifa
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/AtualizarRifa' }
 *     responses:
 *       '200':
 *         description: Rifa atualizada.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/RifaDetalhe' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 *   delete:
 *     operationId: excluirRifa
 *     tags: [Rifas]
 *     summary: Exclui uma rifa sem pedidos pagos ou pendentes
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '204':
 *         description: Rifa excluída.
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /admin/rifas/{id}/sorteio:
 *   post:
 *     operationId: sortearRifa
 *     tags: [Rifas]
 *     summary: Registra o número sorteado de uma rifa
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               numeroSorteado: { type: integer, minimum: 1 }
 *             required: [numeroSorteado]
 *     responses:
 *       '201':
 *         description: Número sorteado e ganhador, se houver.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 numeroSorteado: { type: integer }
 *                 ganhador:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     nome: { type: string }
 *                     contato: { type: string }
 *                   required: [nome]
 *               required: [numeroSorteado, ganhador]
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /admin/vaquinhas:
 *   post:
 *     operationId: criarVaquinha
 *     tags: [Vaquinhas]
 *     summary: Cria uma vaquinha
 *     security:
 *       - BearerAdmin: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CriarVaquinha' }
 *     responses:
 *       '201':
 *         description: Vaquinha criada.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/VaquinhaDetalhe' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /admin/vaquinhas/{id}:
 *   patch:
 *     operationId: atualizarVaquinha
 *     tags: [Vaquinhas]
 *     summary: Atualiza uma vaquinha
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/AtualizarVaquinha' }
 *     responses:
 *       '200':
 *         description: Vaquinha atualizada.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/VaquinhaDetalhe' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 *   delete:
 *     operationId: excluirVaquinha
 *     tags: [Vaquinhas]
 *     summary: Exclui uma vaquinha sem pedidos pagos ou pendentes
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '204':
 *         description: Vaquinha excluída.
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /admin/bingos:
 *   post:
 *     operationId: criarBingo
 *     tags: [Bingos]
 *     summary: Cria um bingo e gera suas cartelas
 *     security:
 *       - BearerAdmin: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CriarBingo' }
 *     responses:
 *       '201':
 *         description: Bingo criado.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/BingoDetalhe' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /admin/bingos/{id}:
 *   patch:
 *     operationId: atualizarBingo
 *     tags: [Bingos]
 *     summary: Atualiza um bingo
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/AtualizarBingo' }
 *     responses:
 *       '200':
 *         description: Bingo atualizado.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/BingoDetalhe' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 *   delete:
 *     operationId: excluirBingo
 *     tags: [Bingos]
 *     summary: Exclui um bingo sem pedidos pagos ou pendentes
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '204':
 *         description: Bingo excluído.
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /admin/bingos/{id}/numeros-sorteados:
 *   post:
 *     operationId: sortearNumeroBingo
 *     tags: [Bingos]
 *     summary: Registra uma bola sorteada no bingo
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               numero: { type: integer, minimum: 1, maximum: 75 }
 *             required: [numero]
 *     responses:
 *       '201':
 *         description: Números sorteados e possíveis ganhadores atualizados.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 numerosSorteados: { type: array, items: { type: integer } }
 *                 possiveisGanhadores: { type: array, items: { $ref: '#/components/schemas/GanhadorBingo' } }
 *               required: [numerosSorteados, possiveisGanhadores]
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /admin/pedidos:
 *   get:
 *     operationId: listarPedidosAdmin
 *     tags: [Admin - Pedidos]
 *     summary: Lista pedidos com filtros administrativos
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: query
 *         name: tipo
 *         schema: { type: string, enum: [rifa, bingo, vaquinha] }
 *       - in: query
 *         name: campanhaId
 *         schema: { type: integer, minimum: 1 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pendente, pago, expirado, cancelado] }
 *       - $ref: '#/components/parameters/Pagina'
 *       - $ref: '#/components/parameters/Limite'
 *     responses:
 *       '200':
 *         description: Pedidos paginados.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [dados, total]
 *               properties:
 *                 dados: { type: array, items: { $ref: '#/components/schemas/PedidoAdmin' } }
 *                 total: { type: integer }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /admin/clientes:
 *   post:
 *     operationId: criarCliente
 *     tags: [Admin - Clientes]
 *     summary: Cadastra um cliente
 *     security:
 *       - BearerAdmin: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CriarCliente' }
 *     responses:
 *       '201':
 *         description: Cliente criado.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Cliente' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 *   get:
 *     operationId: listarClientes
 *     tags: [Admin - Clientes]
 *     summary: Lista clientes
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: query
 *         name: busca
 *         schema: { type: string }
 *       - $ref: '#/components/parameters/Pagina'
 *       - $ref: '#/components/parameters/Limite'
 *     responses:
 *       '200':
 *         description: Clientes paginados.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [dados, total]
 *               properties:
 *                 dados: { type: array, items: { $ref: '#/components/schemas/Cliente' } }
 *                 total: { type: integer }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /admin/clientes/{id}:
 *   get:
 *     operationId: buscarCliente
 *     tags: [Admin - Clientes]
 *     summary: Consulta um cliente
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '200':
 *         description: Dados do cliente.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Cliente' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 *   patch:
 *     operationId: atualizarCliente
 *     tags: [Admin - Clientes]
 *     summary: Atualiza os dados de um cliente
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/AtualizarCliente' }
 *     responses:
 *       '200':
 *         description: Cliente atualizado.
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Cliente' }
 *       default:
 *         $ref: '#/components/responses/Erro'
 *   delete:
 *     operationId: excluirCliente
 *     tags: [Admin - Clientes]
 *     summary: Exclui um cliente sem pedidos associados
 *     security:
 *       - BearerAdmin: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       '204':
 *         description: Cliente excluído.
 *       default:
 *         $ref: '#/components/responses/Erro'
 */
adminRoutes.post('/rifas', rifaController.criar);
adminRoutes.patch('/rifas/:id', rifaController.atualizar);
adminRoutes.post('/rifas/:id/sorteio', rifaController.sortear);
adminRoutes.delete('/rifas/:id', rifaController.excluir);

adminRoutes.post('/vaquinhas', vaquinhaController.criar);
adminRoutes.patch('/vaquinhas/:id', vaquinhaController.atualizar);
adminRoutes.delete('/vaquinhas/:id', vaquinhaController.excluir);

adminRoutes.post('/bingos', bingoController.criar);
adminRoutes.patch('/bingos/:id', bingoController.atualizar);
adminRoutes.post('/bingos/:id/numeros-sorteados', bingoController.sortearNumero);
adminRoutes.delete('/bingos/:id', bingoController.excluir);

adminRoutes.get('/pedidos', pedidoController.listarAdmin);

// CRUD de participantes (model Cliente)
adminRoutes.post('/clientes', clienteController.criar);
adminRoutes.get('/clientes', clienteController.listar);
adminRoutes.get('/clientes/:id', clienteController.buscarPorId);
adminRoutes.patch('/clientes/:id', clienteController.atualizar);
adminRoutes.delete('/clientes/:id', clienteController.excluir);
