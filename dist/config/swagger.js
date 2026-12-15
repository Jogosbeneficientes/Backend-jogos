"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_path_1 = __importDefault(require("node:path"));
const swagger_jsdoc_1 = __importDefault(require("swagger-jsdoc"));
const routesDirectory = node_path_1.default
    .relative(process.cwd(), node_path_1.default.resolve(__dirname, "../routes"))
    .replace(/\\/g, "/");
const swaggerOptions = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "API Backend-jogos",
            version: "1.0.0",
            description: "API de rifas, bingos e vaquinhas com pagamento via PIX.",
        },
        servers: [
            {
                url: "/api/v1",
                description: "API",
            },
        ],
        tags: [
            { name: "Sistema", description: "Estado e informações gerais da API." },
            { name: "Resumo", description: "Indicadores públicos da plataforma." },
            { name: "Rifas", description: "Consulta e administração de rifas." },
            { name: "Vaquinhas", description: "Consulta e administração de vaquinhas." },
            { name: "Bingos", description: "Consulta e administração de bingos." },
            { name: "Pedidos", description: "Compras, doações e pagamentos PIX." },
            { name: "Webhooks", description: "Eventos assinados do provedor PIX." },
            { name: "Admin - Pedidos", description: "Consulta administrativa de pedidos." },
            { name: "Admin - Clientes", description: "Administração de clientes." },
        ],
        components: {
            securitySchemes: {
                BearerAdmin: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Token JWT de administrador.",
                },
                PedidoToken: {
                    type: "apiKey",
                    in: "header",
                    name: "X-Pedido-Token",
                    description: "Token retornado ao criar o pedido.",
                },
                PixSignature: {
                    type: "apiKey",
                    in: "header",
                    name: "x-signature",
                    description: "Assinatura HMAC-SHA256 usada pelo gateway mock.",
                },
                AsaasWebhookToken: {
                    type: "apiKey",
                    in: "header",
                    name: "asaas-access-token",
                    description: "Token compartilhado configurado no webhook Asaas.",
                },
            },
            parameters: {
                Pagina: {
                    name: "pagina",
                    in: "query",
                    description: "Página dos resultados (padrão: 1).",
                    schema: { type: "integer", minimum: 1, default: 1 },
                },
                Limite: {
                    name: "limite",
                    in: "query",
                    description: "Resultados por página (padrão: 20; máximo: 100).",
                    schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
                },
            },
            responses: {
                Erro: {
                    description: "Erro da requisição.",
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/Erro" },
                        },
                    },
                },
            },
            schemas: {
                Erro: {
                    type: "object",
                    properties: {
                        erro: {
                            type: "object",
                            properties: {
                                codigo: { type: "string" },
                                mensagem: { type: "string" },
                                campos: {
                                    type: "object",
                                    additionalProperties: { type: "string" },
                                },
                            },
                            required: ["codigo", "mensagem"],
                        },
                    },
                    required: ["erro"],
                },
                RifaResumo: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        titulo: { type: "string" },
                        descricao: { type: "string" },
                        status: { type: "string", enum: ["ativa", "encerrada", "sorteada", "cancelada"] },
                        precoNumero: { type: "integer", description: "Preço em centavos." },
                        disponiveis: { type: "integer" },
                        vendidos: { type: "integer" },
                        dataSorteio: { type: "string", format: "date-time" },
                    },
                    required: ["id", "titulo", "status", "precoNumero", "disponiveis", "vendidos", "dataSorteio"],
                },
                RifaDetalhe: {
                    allOf: [
                        { $ref: "#/components/schemas/RifaResumo" },
                        {
                            type: "object",
                            properties: {
                                premio: { type: "string" },
                                totalNumeros: { type: "integer" },
                                numeroSorteado: { type: "integer" },
                            },
                            required: ["premio", "totalNumeros"],
                        },
                    ],
                },
                NumeroRifa: {
                    type: "object",
                    properties: {
                        numero: { type: "integer" },
                        status: { type: "string", enum: ["disponivel", "reservado", "vendido"] },
                    },
                    required: ["numero", "status"],
                },
                BingoResumo: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        titulo: { type: "string" },
                        dataHora: { type: "string", format: "date-time" },
                        status: { type: "string", enum: ["em_breve", "vendas_abertas", "em_andamento", "encerrado"] },
                        precoCartela: { type: "integer", description: "Preço em centavos." },
                        cartelasDisponiveis: { type: "integer" },
                    },
                    required: ["id", "titulo", "dataHora", "status", "precoCartela", "cartelasDisponiveis"],
                },
                BingoDetalhe: {
                    allOf: [
                        { $ref: "#/components/schemas/BingoResumo" },
                        {
                            type: "object",
                            properties: {
                                descricao: { type: "string" },
                                premio: { type: "string" },
                                transmissao: {
                                    type: "object",
                                    properties: {
                                        aoVivo: { type: "boolean" },
                                        youtubeUrl: { type: "string", format: "uri" },
                                        inicio: { type: "string", format: "date-time" },
                                    },
                                    required: ["aoVivo", "inicio"],
                                },
                            },
                            required: ["premio", "transmissao"],
                        },
                    ],
                },
                Cartela: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        numeros: { type: "array", items: { type: "integer" }, minItems: 15, maxItems: 15 },
                        status: { type: "string", enum: ["disponivel", "reservada", "vendida"] },
                    },
                    required: ["id", "numeros", "status"],
                },
                GanhadorBingo: {
                    type: "object",
                    properties: {
                        premio: { type: "string", enum: ["quadra", "linha", "cartela_cheia"] },
                        codigoCartela: { type: "integer" },
                        nomeExibicao: { type: "string" },
                    },
                    required: ["premio", "codigoCartela", "nomeExibicao"],
                },
                VaquinhaResumo: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        titulo: { type: "string" },
                        meta: { type: "integer", description: "Meta em centavos." },
                        arrecadado: { type: "integer", description: "Total arrecadado em centavos." },
                        status: { type: "string", enum: ["ativa", "encerrada", "cancelada"] },
                    },
                    required: ["id", "titulo", "meta", "arrecadado", "status"],
                },
                VaquinhaDetalhe: {
                    allOf: [
                        { $ref: "#/components/schemas/VaquinhaResumo" },
                        {
                            type: "object",
                            properties: {
                                descricao: { type: "string" },
                                falta: { type: "integer", description: "Valor restante em centavos." },
                                percentual: { type: "integer" },
                                marcos: {
                                    type: "array",
                                    items: {
                                        type: "object",
                                        properties: {
                                            percentual: { type: "integer" },
                                            atingido: { type: "boolean" },
                                        },
                                        required: ["percentual", "atingido"],
                                    },
                                },
                                mensagem: { type: "string" },
                                totalApoiadores: { type: "integer" },
                                dataEncerramento: { type: "string", format: "date-time" },
                                valoresSugeridos: { type: "array", items: { type: "integer" } },
                            },
                            required: ["falta", "percentual", "marcos", "mensagem", "totalApoiadores", "valoresSugeridos"],
                        },
                    ],
                },
                Apoiador: {
                    type: "object",
                    properties: {
                        nomeExibicao: { type: "string" },
                        valor: { type: "integer", description: "Doação em centavos." },
                        data: { type: "string", format: "date-time" },
                    },
                    required: ["nomeExibicao", "valor", "data"],
                },
                Participante: {
                    type: "object",
                    properties: {
                        nome: { type: "string", maxLength: 120 },
                        contato: { type: "string", description: "E-mail válido ou telefone com DDD." },
                    },
                    required: ["nome", "contato"],
                },
                ItemPedido: {
                    type: "object",
                    properties: {
                        tipo: { type: "string", enum: ["rifa", "bingo", "vaquinha"] },
                        campanhaId: { type: "integer" },
                        quantidade: { type: "integer" },
                        valorUnitario: { type: "integer", description: "Valor em centavos." },
                        numeros: { type: "array", items: { type: "integer" } },
                    },
                    required: ["tipo", "campanhaId", "quantidade", "valorUnitario", "numeros"],
                },
                Pedido: {
                    type: "object",
                    properties: {
                        pedidoId: { type: "integer" },
                        tokenPedido: { type: "string", description: "Usado no cabeçalho X-Pedido-Token." },
                        status: { type: "string", enum: ["pendente", "pago", "expirado", "cancelado"] },
                        descricao: { type: "string" },
                        itens: { type: "array", items: { $ref: "#/components/schemas/ItemPedido" } },
                        valorTotal: { type: "integer", description: "Valor em centavos." },
                        pix: {
                            type: "object",
                            description: "Cobrança PIX dinâmica criada pelo provedor de pagamento.",
                            properties: {
                                qrCodeBase64: { type: "string", format: "byte" },
                                copiaECola: { type: "string" },
                                expiraEm: { type: "string", format: "date-time" },
                            },
                            required: ["qrCodeBase64", "copiaECola", "expiraEm"],
                        },
                        pagoEm: { type: "string", format: "date-time" },
                    },
                    required: ["pedidoId", "status", "descricao", "itens", "valorTotal"],
                },
                Cliente: {
                    type: "object",
                    properties: {
                        id: { type: "integer" },
                        nome: { type: "string" },
                        telefone: { type: "string" },
                        cpf: { type: "string" },
                        email: { type: "string", format: "email" },
                        dataCriacao: { type: "string", format: "date-time" },
                    },
                    required: ["id", "nome", "dataCriacao"],
                },
                CriarRifa: {
                    type: "object",
                    properties: {
                        titulo: { type: "string", maxLength: 120 },
                        descricao: { type: "string", maxLength: 2000 },
                        premio: { type: "string", maxLength: 200 },
                        precoNumero: { type: "integer", minimum: 1, maximum: 10000000, description: "Preço em centavos." },
                        totalNumeros: { type: "integer", minimum: 2, maximum: 10000 },
                        dataSorteio: { type: "string", format: "date-time" },
                    },
                    required: ["titulo", "premio", "precoNumero", "totalNumeros", "dataSorteio"],
                },
                AtualizarRifa: {
                    type: "object",
                    properties: {
                        titulo: { type: "string", maxLength: 120 },
                        descricao: { type: "string", maxLength: 2000 },
                        premio: { type: "string", maxLength: 200 },
                        dataSorteio: { type: "string", format: "date-time" },
                        status: { type: "string", enum: ["ativa", "encerrada", "cancelada"] },
                    },
                },
                CriarBingo: {
                    type: "object",
                    properties: {
                        titulo: { type: "string", maxLength: 120 },
                        descricao: { type: "string", maxLength: 2000 },
                        premio: { type: "string", maxLength: 200 },
                        dataHora: { type: "string", format: "date-time" },
                        precoCartela: { type: "integer", minimum: 1, maximum: 10000000, description: "Preço em centavos." },
                        quantidadeCartelas: { type: "integer", minimum: 1, maximum: 5000 },
                        youtubeUrl: { type: "string", format: "uri" },
                    },
                    required: ["titulo", "premio", "dataHora", "precoCartela", "quantidadeCartelas"],
                },
                AtualizarBingo: {
                    type: "object",
                    properties: {
                        titulo: { type: "string", maxLength: 120 },
                        descricao: { type: "string", maxLength: 2000 },
                        premio: { type: "string", maxLength: 200 },
                        dataHora: { type: "string", format: "date-time" },
                        youtubeUrl: { type: "string", format: "uri" },
                        status: { type: "string", enum: ["em_breve", "vendas_abertas", "em_andamento", "encerrado"] },
                        aoVivo: { type: "boolean" },
                    },
                },
                CriarVaquinha: {
                    type: "object",
                    properties: {
                        titulo: { type: "string", maxLength: 120 },
                        descricao: { type: "string", maxLength: 2000 },
                        meta: { type: "integer", minimum: 100, maximum: 1000000000, description: "Meta em centavos." },
                        dataEncerramento: { type: "string", format: "date-time" },
                    },
                    required: ["titulo", "meta"],
                },
                AtualizarVaquinha: {
                    type: "object",
                    properties: {
                        titulo: { type: "string", maxLength: 120 },
                        descricao: { type: "string", maxLength: 2000 },
                        dataEncerramento: { type: "string", format: "date-time" },
                        status: { type: "string", enum: ["ativa", "encerrada", "cancelada"] },
                    },
                },
                CriarPedido: {
                    type: "object",
                    properties: {
                        tipo: { type: "string", enum: ["rifa", "bingo", "vaquinha"] },
                        campanhaId: { type: "integer", minimum: 1 },
                        participante: { $ref: "#/components/schemas/Participante" },
                        numeros: {
                            type: "array",
                            items: { type: "integer" },
                            minItems: 1,
                            maxItems: 50,
                            uniqueItems: true,
                            description: "Obrigatório para rifas; números únicos da rifa.",
                        },
                        cartelaIds: {
                            type: "array",
                            items: { type: "integer" },
                            minItems: 1,
                            maxItems: 50,
                            uniqueItems: true,
                            description: "Obrigatório para bingos; IDs das cartelas.",
                        },
                        valor: { type: "integer", minimum: 500, maximum: 10000000, description: "Obrigatório para vaquinhas; valor em centavos." },
                        anonimo: { type: "boolean", description: "Aplicável a doações para vaquinhas." },
                    },
                    required: ["tipo", "campanhaId", "participante"],
                },
                CriarCliente: {
                    type: "object",
                    properties: {
                        nome: { type: "string", maxLength: 120 },
                        telefone: { type: "string", maxLength: 20 },
                        cpf: { type: "string", maxLength: 14 },
                        email: { type: "string", format: "email", maxLength: 254 },
                    },
                    required: ["nome"],
                },
                AtualizarCliente: {
                    type: "object",
                    properties: {
                        nome: { type: "string", maxLength: 120 },
                        telefone: { type: "string", maxLength: 20 },
                        cpf: { type: "string", maxLength: 14 },
                        email: { type: "string", format: "email", maxLength: 254 },
                    },
                },
                Resumo: {
                    type: "object",
                    properties: {
                        totalArrecadado: { type: "integer", description: "Valor em centavos." },
                        rifasAtivas: { type: "integer" },
                        bingosAtivos: { type: "integer" },
                        vaquinhasAtivas: { type: "integer" },
                        destaque: {
                            type: "object",
                            nullable: true,
                            properties: {
                                id: { type: "integer" },
                                titulo: { type: "string" },
                                percentual: { type: "integer" },
                            },
                            required: ["id", "titulo", "percentual"],
                        },
                    },
                    required: ["totalArrecadado", "rifasAtivas", "bingosAtivos", "vaquinhasAtivas", "destaque"],
                },
                PedidoAdmin: {
                    allOf: [
                        { $ref: "#/components/schemas/Pedido" },
                        {
                            type: "object",
                            properties: {
                                participante: {
                                    type: "object",
                                    properties: {
                                        id: { type: "integer" },
                                        nome: { type: "string" },
                                        contato: { type: "string" },
                                    },
                                    required: ["id", "nome"],
                                },
                                pagamento: {
                                    type: "object",
                                    properties: {
                                        status: { type: "string" },
                                        valor: { type: "integer", description: "Valor em centavos." },
                                        transacaoId: { type: "string" },
                                    },
                                    required: ["status", "valor"],
                                },
                            },
                        },
                    ],
                },
            },
        },
    },
    apis: [
        `${routesDirectory}/index.ts`,
        `${routesDirectory}/index.js`,
        `${routesDirectory}/public.routes.ts`,
        `${routesDirectory}/public.routes.js`,
        `${routesDirectory}/admin.routes.ts`,
        `${routesDirectory}/admin.routes.js`,
    ],
};
const swaggerDocs = (0, swagger_jsdoc_1.default)(swaggerOptions);
exports.default = swaggerDocs;
