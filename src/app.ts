import express from 'express';
import 'express-async-errors';
import cors from 'cors';
import helmet from 'helmet';
import { corsOptions } from './config/cors';
import { env } from './config/env';
import swaggerUi from 'swagger-ui-express';
import swaggerDocs from './config/swagger';
import { routes } from './routes';
import { errorMiddleware } from './middlewares/error.middleware';
import { apiRateLimiter } from './middlewares/rate-limit.middleware';
import { AppError } from './utils/AppError';

export const app = express();

app.set('trust proxy', env.trustProxyHops);

const apiSecurityHeaders = helmet();
const docsSecurityHeaders = helmet({ contentSecurityPolicy: false });
app.use((req, res, next) => {
  const securityHeaders = req.path.startsWith('/api-docs') ? docsSecurityHeaders : apiSecurityHeaders;
  securityHeaders(req, res, next);
});

app.use(cors(corsOptions));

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

app.use('/api/v1', apiRateLimiter, routes);

// 404 no mesmo formato de erro da API
app.use((_req, _res, next) => {
  next(new AppError('Rota não encontrada.', 404, 'ROTA_NAO_ENCONTRADA'));
});

// Deve ser o último middleware
app.use(errorMiddleware);
