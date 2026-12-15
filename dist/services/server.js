"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/*import express from "express";
import swaggerUi from "swagger-ui-express";
import healthRoutes from "../routes/healthRoutes.js";
import swaggerDocs from "../../config/swagger.js";

const app = express();

app.use(healthRoutes);
app.use(express.json());

// Documentação Swagger
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerDocs)
);

// Rota simples para testar o servidor
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Servidor funcionando!",
  });
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});


/*import express from 'express';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';

const app = express();

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Api jogos-beneficentes',
      version: '1.0.0',
      description: 'Documentação gerada com Swagger',
    },
    servers: [
      {
        url: 'http://localhost:3000',
      },
    ],
  },
  // Aponte para os arquivos .ts onde suas rotas estão definidas
  apis: ['./src/routes/*.ts'],
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);

// Rota da interface visual
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

app.listen(3000, () => {
  console.log('Swagger rodando em http://localhost:3000/api-docs');
});

/*import express from "express";
import swaggerUi from "swagger-ui-express";
import swaggerDocs from "./config/swagger.js";

const app = express();

app.use(express.json());

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerDocs)
);

// Aqui serão registradas as rotas da aplicação.

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});*/ 
