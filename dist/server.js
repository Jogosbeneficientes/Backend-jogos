import express from "express";
import swaggerUi from "swagger-ui-express";
import swaggerDocs from "./config/swagger.js";
import testeServidorRoutes from "./routes/teste_servidorRoutes.js";
import rifasRoutes from "./routes/rifasRoutes.js";
const app = express();
// Middlewares
app.use(express.json());
// Documentação Swagger
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocs));
// Rotas do sistema
app.use(testeServidorRoutes);
app.use(rifasRoutes);
// Inicialização do servidor
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});
export default app;
//# sourceMappingURL=server.js.map