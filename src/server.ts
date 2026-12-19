import dotenv from 'dotenv';
dotenv.config();

import { app } from './app';
import { encerramentoPedidoService } from './repositories/container';
import { env } from './config/env';

const PORT = Number(process.env.PORT) || 3000;

if (process.env.NODE_ENV === 'production') {
  void env.jwtSecret;
  void env.adminJwtSecret;
  void env.adminJwtIssuer;
  void env.adminJwtAudience;
  void env.pixWebhookSecret;
  void env.trustProxyHops;
}

app.listen(PORT, () => {
  console.log(`Jogos Beneficentes API rodando em http://localhost:${PORT}/api/v1`);
  console.log(`Healthcheck: http://localhost:${PORT}/api/v1/health`);
  console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});

// Libera reservas cujo PIX venceu (ex.: 15 min). Além deste job, a expiração também é aplicada
// sob demanda (ao listar, reservar e consultar), então o sistema continua correto se ele atrasar.
const INTERVALO_EXPIRACAO_MS = 60_000;
setInterval(() => {
  encerramentoPedidoService
    .expirarPendentes()
    .then((n) => n > 0 && console.log(`${n} pedido(s) expirado(s) e liberado(s).`))
    .catch((erro) => console.error('Falha ao expirar pedidos pendentes:', erro));
}, INTERVALO_EXPIRACAO_MS).unref();
