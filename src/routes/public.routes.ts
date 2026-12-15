import { Router } from 'express';
import {
  bingoController,
  pedidoController,
  resumoController,
  rifaController,
  vaquinhaController,
  webhookController,
} from '../repositories/container';

export const publicRoutes = Router();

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
publicRoutes.post('/pedidos', pedidoController.criar);
publicRoutes.get('/pedidos/:id', pedidoController.buscarPorId);
publicRoutes.delete('/pedidos/:id', pedidoController.cancelar);

// Autenticado pela assinatura do provedor (não por JWT)
publicRoutes.post('/webhooks/pix', webhookController.pix);
