import swaggerJsdoc from "swagger-jsdoc";
const swaggerOptions = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "API Backend-jogos",
            version: "1.0.0",
            description: "Documentação da API Backend-jogos",
        },
        servers: [
            {
                url: "http://localhost:3000",
                description: "Servidor local",
            },
        ],
    },
    apis: ["./src/routes/*.ts"],
};
const swaggerDocs = swaggerJsdoc(swaggerOptions);
export default swaggerDocs;
//# sourceMappingURL=swagger.js.map