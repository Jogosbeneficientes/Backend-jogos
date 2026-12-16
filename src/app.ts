import express from 'express';
import 'express-async-errors';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import swaggerDocs from './config/swagger';
import { routes } from './routes';
import { errorMiddleware } from './middlewares/error.middleware';
import { AppError } from './utils/AppError';

export const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Pedido-Token', 'X-Signature','asaas-access-token',],
  })
);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));
app.get('/api-docs.json', (_req, res) => {
  res.json(swaggerDocs);
});

// Guarda o corpo bruto: a assinatura do webhook PIX é calculada sobre ele.
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as express.Request).rawBody = buf;
    },
  })
);

app.use('/api/v1', routes);

// 404 no mesmo formato de erro da API
app.use((_req, _res, next) => {
  next(new AppError('Rota não encontrada.', 404, 'ROTA_NAO_ENCONTRADA'));
});

// Deve ser o último middleware
app.use(errorMiddleware);
