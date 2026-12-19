CREATE OR REPLACE FUNCTION public.jsonb_integer_array(input_value jsonb)
RETURNS integer[]
LANGUAGE plpgsql
IMMUTABLE
STRICT
AS $function$
DECLARE
  result integer[] := ARRAY[]::integer[];
  column_name text;
  column_values jsonb;
  number_value text;
BEGIN
  IF jsonb_typeof(input_value) = 'array' THEN
    FOR number_value IN
      SELECT * FROM jsonb_array_elements_text(input_value)
    LOOP
      IF number_value !~ '^-?[0-9]+$' THEN
        RAISE EXCEPTION 'JSON array contains a non-integer value';
      END IF;
      result := array_append(result, number_value::integer);
    END LOOP;
    RETURN result;
  END IF;

  IF jsonb_typeof(input_value) <> 'object'
     OR (SELECT count(*) FROM jsonb_object_keys(input_value)) <> 5
     OR EXISTS (
       SELECT 1
       FROM jsonb_object_keys(input_value) AS keys(key)
       WHERE key NOT IN ('B', 'I', 'N', 'G', 'O')
     ) THEN
    RAISE EXCEPTION 'JSON bingo card must contain B, I, N, G, and O columns';
  END IF;

  FOREACH column_name IN ARRAY ARRAY['B', 'I', 'N', 'G', 'O']
  LOOP
    column_values := input_value -> column_name;
    IF jsonb_typeof(column_values) <> 'array' THEN
      RAISE EXCEPTION 'JSON bingo card column must be an array';
    END IF;

    FOR number_value IN
      SELECT * FROM jsonb_array_elements_text(column_values)
    LOOP
      IF number_value !~ '^-?[0-9]+$' THEN
        RAISE EXCEPTION 'JSON bingo card contains a non-integer value';
      END IF;
      result := array_append(result, number_value::integer);
    END LOOP;
  END LOOP;

  RETURN result;
END;
$function$;

DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'bingo'
      AND column_name = 'numeros_sorteados' AND data_type = 'jsonb'
  ) THEN
    ALTER TABLE "bingo" ALTER COLUMN "numeros_sorteados" DROP DEFAULT;
    ALTER TABLE "bingo"
      ALTER COLUMN "numeros_sorteados" TYPE integer[]
      USING public.jsonb_integer_array("numeros_sorteados");
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'cartela_bingo'
      AND column_name = 'numeros' AND data_type = 'jsonb'
  ) THEN
    ALTER TABLE "cartela_bingo"
      ALTER COLUMN "numeros" TYPE integer[]
      USING public.jsonb_integer_array("numeros");
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'itens_pedido'
      AND column_name = 'numeros_selecionados' AND data_type = 'jsonb'
  ) THEN
    ALTER TABLE "itens_pedido" ALTER COLUMN "numeros_selecionados" DROP DEFAULT;
    ALTER TABLE "itens_pedido"
      ALTER COLUMN "numeros_selecionados" TYPE integer[]
      USING CASE
        WHEN "numeros_selecionados" IS NULL THEN ARRAY[]::integer[]
        ELSE public.jsonb_integer_array("numeros_selecionados")
      END;
  END IF;

  UPDATE "itens_pedido"
  SET "numeros_selecionados" = ARRAY[]::integer[]
  WHERE "numeros_selecionados" IS NULL;

  ALTER TABLE "itens_pedido"
    ALTER COLUMN "numeros_selecionados" SET NOT NULL;
END;
$migration$;

ALTER TABLE "rifas" DROP CONSTRAINT IF EXISTS "ck_rifas_status";
ALTER TABLE "rifas"
  ADD CONSTRAINT "ck_rifas_status"
  CHECK (status IN ('RASCUNHO', 'ATIVA', 'ENCERRADA', 'SORTEADA', 'CANCELADA', 'ativa', 'encerrada', 'sorteada', 'cancelada'));

ALTER TABLE "numero_rifas" DROP CONSTRAINT IF EXISTS "ck_numero_rifas_status";
ALTER TABLE "numero_rifas"
  ADD CONSTRAINT "ck_numero_rifas_status"
  CHECK (status IN ('RESERVADO', 'PAGO', 'CANCELADO', 'disponivel', 'reservado', 'vendido'));

ALTER TABLE "bingo" DROP CONSTRAINT IF EXISTS "ck_bingo_status";
ALTER TABLE "bingo"
  ADD CONSTRAINT "ck_bingo_status"
  CHECK (status IN ('AGENDADO', 'EM_ANDAMENTO', 'FINALIZADO', 'CANCELADO', 'em_breve', 'vendas_abertas', 'em_andamento', 'encerrado'));

ALTER TABLE "cartela_bingo" DROP CONSTRAINT IF EXISTS "ck_cartela_bingo_status";
ALTER TABLE "cartela_bingo"
  ADD CONSTRAINT "ck_cartela_bingo_status"
  CHECK (status IN ('PENDENTE', 'ATIVA', 'PREMIADA', 'CANCELADA', 'disponivel', 'reservada', 'vendida'));

ALTER TABLE "vaquinha" DROP CONSTRAINT IF EXISTS "ck_vaquinha_status";
ALTER TABLE "vaquinha"
  ADD CONSTRAINT "ck_vaquinha_status"
  CHECK (status IN ('ATIVA', 'PAUSADA', 'CONCLUIDA', 'CANCELADA', 'ativa', 'pausada', 'concluida', 'cancelada'));

ALTER TABLE "pedidos" DROP CONSTRAINT IF EXISTS "ck_pedidos_status";
ALTER TABLE "pedidos"
  ADD CONSTRAINT "ck_pedidos_status"
  CHECK (status IN ('AGUARDANDO_PAGAMENTO', 'PAGO', 'EXPIRADO', 'CANCELADO', 'pendente', 'pago', 'expirado', 'cancelado'));

ALTER TABLE "itens_pedido" DROP CONSTRAINT IF EXISTS "ck_itens_pedido_tipo";
ALTER TABLE "itens_pedido"
  ADD CONSTRAINT "ck_itens_pedido_tipo"
  CHECK (tipo IN ('RIFA', 'BINGO', 'VAQUINHA', 'rifa', 'bingo', 'vaquinha'));

ALTER TABLE "pagamentos" DROP CONSTRAINT IF EXISTS "ck_pagamentos_metodo";
ALTER TABLE "pagamentos"
  ADD CONSTRAINT "ck_pagamentos_metodo"
  CHECK (metodo IN ('PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'DINHEIRO', 'pix'));

ALTER TABLE "pagamentos" DROP CONSTRAINT IF EXISTS "ck_pagamentos_status";
ALTER TABLE "pagamentos"
  ADD CONSTRAINT "ck_pagamentos_status"
  CHECK (status IN ('PENDENTE', 'APROVADO', 'RECUSADO', 'ESTORNADO', 'EXPIRADO', 'pendente', 'pago', 'expirado', 'cancelado', 'pago_apos_expiracao'));

ALTER TABLE "doacoes" DROP CONSTRAINT IF EXISTS "ck_doacoes_status_pagamento";
ALTER TABLE "doacoes"
  ADD CONSTRAINT "ck_doacoes_status_pagamento"
  CHECK (status_pagamento IN ('PENDENTE', 'CONFIRMADA', 'CANCELADA', 'pendente', 'pago', 'cancelado', 'expirado'));

ALTER TABLE "pagamentos"
  ADD COLUMN IF NOT EXISTS "pix_expira_em" TIMESTAMP(3);

ALTER TABLE "numero_rifas" ALTER COLUMN "usuario_id" DROP NOT NULL;
ALTER TABLE "cartela_bingo" ALTER COLUMN "usuario_id" DROP NOT NULL;
ALTER TABLE "vaquinha" ALTER COLUMN "data_fim" DROP NOT NULL;
ALTER TABLE "clientes" ALTER COLUMN "telefone" DROP NOT NULL;
ALTER TABLE "clientes" ALTER COLUMN "cpf" DROP NOT NULL;
ALTER TABLE "clientes" ALTER COLUMN "email" DROP NOT NULL;

DROP FUNCTION public.jsonb_integer_array(jsonb);
