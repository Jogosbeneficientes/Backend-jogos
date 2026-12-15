"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const app_1 = require("./app");
const container_1 = require("./repositories/container");
const PORT = Number(process.env.PORT) || 3000;
app_1.app.listen(PORT, () => {
    console.log(`Jogos Beneficentes API rodando em http://localhost:${PORT}/api/v1`);
    console.log(`Healthcheck: http://localhost:${PORT}/api/v1/health`);
    console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});
// Libera reservas cujo PIX venceu (ex.: 15 min). Além deste job, a expiração também é aplicada
// sob demanda (ao listar, reservar e consultar), então o sistema continua correto se ele atrasar.
const INTERVALO_EXPIRACAO_MS = 60_000;
setInterval(() => {
    container_1.encerramentoPedidoService
        .expirarPendentes()
        .then((n) => n > 0 && console.log(`${n} pedido(s) expirado(s) e liberado(s).`))
        .catch((erro) => console.error('Falha ao expirar pedidos pendentes:', erro));
}, INTERVALO_EXPIRACAO_MS).unref();
