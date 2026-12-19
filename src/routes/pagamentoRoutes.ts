import { Router } from 'express';
import { env } from '../config/env';
import { orderRateLimiter } from '../middlewares/rate-limit.middleware';
import { pedidoController, webhookController } from '../repositories/container';

const router = Router();

/**
 * @openapi
 * /pagamentos/configuracao:
 *   get:
 *     operationId: consultarConfiguracaoPix
 *     tags: [Pagamentos]
 *     summary: Informa qual provedor Pix está selecionado, sem afirmar que a conta está apta a receber
 *     responses:
 *       '200':
 *         description: Estado público da configuração, sem expor credenciais.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [provedor, estadoDaConta]
 *               properties:
 *                 provedor: { type: string, enum: [asaas, mock] }
 *                 estadoDaConta: { type: string, enum: [nao_verificada, nao_aplicavel] }
 *       default:
 *         $ref: '#/components/responses/Erro'
 */
router.get('/pagamentos/configuracao', (_req, res) => {
  res.status(200).json({
    provedor: env.pixProvider,
    estadoDaConta: env.pixProvider === 'asaas' ? 'nao_verificada' : 'nao_aplicavel',
  });
});

router.post('/pedidos', orderRateLimiter, pedidoController.criar);
router.get('/pedidos/:id', pedidoController.buscarPorId);
router.delete('/pedidos/:id', pedidoController.cancelar);
router.post('/webhooks/pix', webhookController.pix);

export default router;
