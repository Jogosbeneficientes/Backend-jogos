import { Router } from 'express';
import { adminRoutes } from './admin.routes';
import { publicRoutes } from './public.routes';

export const routes = Router();

routes.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'online',
    aplicacao: 'Jogos Beneficentes API',
    versao: '1.0.0',
    dataHora: new Date().toISOString(),
  });
});

routes.use('/admin', adminRoutes);
routes.use('/', publicRoutes);
