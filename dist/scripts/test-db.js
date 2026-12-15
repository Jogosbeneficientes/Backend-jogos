"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_js_1 = __importDefault(require("../services/prisma.js"));
async function testarConexao() {
    try {
        await prisma_js_1.default.$connect();
        const resultado = await prisma_js_1.default.$queryRaw `
      SELECT 1 AS conexao
    `;
        console.log("Conexão com PostgreSQL realizada!");
        console.log("Resultado:", resultado);
    }
    catch (error) {
        console.error("Erro na conexão com PostgreSQL:", error);
    }
    finally {
        await prisma_js_1.default.$disconnect();
    }
}
testarConexao();
