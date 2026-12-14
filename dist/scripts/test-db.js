import prisma from "../services/prisma.js";
async function testarConexao() {
    try {
        await prisma.$connect();
        const resultado = await prisma.$queryRaw `
      SELECT 1 AS conexao
    `;
        console.log("Conexão com PostgreSQL realizada!");
        console.log("Resultado:", resultado);
    }
    catch (error) {
        console.error("Erro na conexão com PostgreSQL:", error);
    }
    finally {
        await prisma.$disconnect();
    }
}
testarConexao();
//# sourceMappingURL=test-db.js.map