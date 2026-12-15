import { Request, Response } from 'express';
import { PagamentoWebhookService } from '../services/pagamento-webhook.service';

export class WebhookController {
  constructor(private webhookService: PagamentoWebhookService) {}

  pix = async (req: Request, res: Response): Promise<void> => {
    const assinatura = req.header('asaas-access-token') ?? req.header('x-signature');
    await this.webhookService.processar(req.rawBody, assinatura, req.body);
    res.status(200).json({ recebido: true });
  };
}
