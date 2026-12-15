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
