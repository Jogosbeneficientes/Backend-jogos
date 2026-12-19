import { Router } from 'express';
import { adminRoutes } from './admin.routes';
import pagamentoRoutes from './pagamentoRoutes';
import { publicRoutes } from './public.routes';

export const routes = Router();

/**
 * @openapi
 * /:
 *   get:
 *     operationId: obterInformacoesApi
 *     tags: [Sistema]
 *     summary: Exibe informações básicas da API e links úteis
 *     responses:
 *       '200':
 *         description: API online com links para saúde e documentação.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [status, aplicacao, versao, links]
 *               properties:
 *                 status: { type: string, example: online }
 *                 aplicacao: { type: string, example: Jogos Beneficentes API }
 *                 versao: { type: string, example: '1.0.0' }
 *                 links:
 *                   type: object
 *                   properties:
 *                     health: { type: string, example: /api/v1/health }
 *                     documentacao: { type: string, example: /api-docs }
 *       default:
 *         $ref: '#/components/responses/Erro'
 * /health:
 *   get:
 *     operationId: consultarHealth
 *     tags: [Sistema]
 *     summary: Verifica se a API está disponível
 *     responses:
 *       '200':
 *         description: API online.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [status, aplicacao, versao, dataHora]
 *               properties:
 *                 status: { type: string, example: online }
 *                 aplicacao: { type: string, example: Jogos Beneficentes API }
 *                 versao: { type: string, example: '1.0.0' }
 *                 dataHora: { type: string, format: date-time }
 *       default:
 *         $ref: '#/components/responses/Erro'
 */
routes.get('/', (_req, res) => {
  res.status(200).json({
    status: 'online',
    aplicacao: 'Jogos Beneficentes API',
    versao: '1.0.0',
    links: {
      health: '/api/v1/health',
      documentacao: '/api-docs',
    },
  });
});

routes.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'online',
    aplicacao: 'Jogos Beneficentes API',
    versao: '1.0.0',
    dataHora: new Date().toISOString(),
  });
});

routes.use('/admin', adminRoutes);
routes.use('/', pagamentoRoutes);
routes.use('/', publicRoutes);
