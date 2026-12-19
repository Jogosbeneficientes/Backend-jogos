-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "bingo" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "valor_cartela" DECIMAL(10,2) NOT NULL,
    "premio" TEXT NOT NULL,
    "data_evento" TIMESTAMP(3) NOT NULL,
    "link_transmissao" TEXT,
    "numeros_sorteados" INTEGER[],
    "ganhador_usuario_id" INTEGER,
    "status" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bingo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cartela_bingo" (
    "id" SERIAL NOT NULL,
    "bingo_id" INTEGER NOT NULL,
    "usuario_id" INTEGER,
    "numeros" INTEGER[],
    "status" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cartela_bingo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vaquinha" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "meta_valor" DECIMAL(10,2) NOT NULL,
    "valor_arrecadado" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "data_inicio" TIMESTAMP(3) NOT NULL,
    "data_fim" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vaquinha_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doacoes" (
    "id" SERIAL NOT NULL,
    "vaquinha_id" INTEGER NOT NULL,
    "usuario_id" INTEGER,
    "nome_doador_exibicao" TEXT,
    "valor" DECIMAL(10,2) NOT NULL,
    "anonima" BOOLEAN NOT NULL DEFAULT false,
    "status_pagamento" TEXT NOT NULL,
    "data_doacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "doacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedidos" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "valor_total" DECIMAL(10,2) NOT NULL,
    "status" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pedidos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "itens_pedido" (
    "id" SERIAL NOT NULL,
    "pedido_id" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "referencia_id" INTEGER NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "valor_unitario" DECIMAL(10,2) NOT NULL,
    "numeros_selecionados" INTEGER[],

    CONSTRAINT "itens_pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pagamentos" (
    "id" SERIAL NOT NULL,
    "pedido_id" INTEGER NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "metodo" TEXT NOT NULL,
    "codigo_pix" TEXT,
    "transacao_id" TEXT,
    "status" TEXT NOT NULL,
    "pix_expira_em" TIMESTAMP(3),
    "data_pagamento" TIMESTAMP(3),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pagamentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rifas" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "premio" TEXT NOT NULL,
    "valor_numero" DECIMAL(10,2) NOT NULL,
    "quantidade_numeros" INTEGER NOT NULL,
    "data_sorteio" TIMESTAMP(3) NOT NULL,
    "numero_sorteado" INTEGER,
    "ganhador_usuario_id" INTEGER,
    "status" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rifas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "numero_rifas" (
    "id" SERIAL NOT NULL,
    "rifa_id" INTEGER NOT NULL,
    "usuario_id" INTEGER,
    "numero" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "reservado_ate" TIMESTAMP(3),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "numero_rifas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT,
    "cpf" TEXT,
    "email" TEXT,
    "data_criacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "numero_rifas_rifa_id_numero_key" ON "numero_rifas"("rifa_id", "numero");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_cpf_key" ON "clientes"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_email_key" ON "clientes"("email");

-- AddForeignKey
ALTER TABLE "cartela_bingo" ADD CONSTRAINT "cartela_bingo_bingo_id_fkey" FOREIGN KEY ("bingo_id") REFERENCES "bingo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doacoes" ADD CONSTRAINT "doacoes_vaquinha_id_fkey" FOREIGN KEY ("vaquinha_id") REFERENCES "vaquinha"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "itens_pedido" ADD CONSTRAINT "itens_pedido_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagamentos" ADD CONSTRAINT "pagamentos_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "numero_rifas" ADD CONSTRAINT "numero_rifas_rifa_id_fkey" FOREIGN KEY ("rifa_id") REFERENCES "rifas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

