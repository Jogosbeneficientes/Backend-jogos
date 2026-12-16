# API Jogos Beneficentes

Back-end em **Node.js + TypeScript + Express + Prisma (PostgreSQL)** para rifas, bingos e vaquinhas com pagamento via PIX.
Segue a mesma arquitetura em camadas do projeto de referência (`tecinfo-backend-crud`):

```
src/
  config/        database (Prisma singleton + TransactionRunner), env e limites comerciais
  models/        entidades de domínio (dinheiro em centavos)
  dtos/          contratos de entrada e saída
  repositories/  acesso a dados (Prisma) + container.ts (injeção de dependência manual)
  strategies/    uma estratégia por tipo de campanha (rifa, bingo, vaquinha)
  gateways/      contrato do provedor PIX + implementação mock
  services/      regras de negócio
  controllers/   camada HTTP
  routes/        public.routes.ts e admin.routes.ts
  middlewares/   auth (JWT) e erros
  utils/         AppError, validador, paginação, regras do bingo, etc.
  tests/         testes (node:test via tsx)
```

## Como rodar

```bash
cp .env.example .env          # ajuste DATABASE_URL, JWT_SECRET e PIX_WEBHOOK_SECRET
npm install
npx prisma migrate dev --name init    # ou: npx prisma db push
npm run dev
npm test
```

Token de admin para desenvolvimento (o schema não tem tabela de usuários): `npm run token:admin`.
Use como `Authorization: Bearer <token>` nas rotas `/api/v1/admin/*`.

## CORS do frontend

Em desenvolvimento, a API permite por padrão `http://localhost:5173` e `http://127.0.0.1:5173`. Configure `CORS_ORIGIN` com uma lista de origens separadas por vírgula para usar outras portas ou o domínio publicado do frontend. Use `*` sozinho para permitir qualquer origem:

```env
CORS_ORIGIN=*
```

`*` permite que qualquer site faça chamadas de navegador à API; prefira origens específicas quando possível. CORS não substitui autenticação/autorização da API. Informe somente a origem (protocolo, host e porta), sem caminho ou barra final, quando usar a lista. Em produção, `CORS_ORIGIN` é obrigatório. O CORS libera `Authorization` para tokens Bearer e `X-Pedido-Token` para consulta de pedidos, mas não habilita cookies/credenciais cross-site.

## Pagamentos PIX

Em desenvolvimento, `PIX_PROVIDER=mock` mantém o fluxo de testes sem movimentar dinheiro. Para criar cobranças PIX dinâmicas reais no Asaas, configure no `.env`:

```env
PIX_PROVIDER=asaas
ASAAS_API_URL=https://api-sandbox.asaas.com/v3
ASAAS_API_KEY=<chave da conta Sandbox>
ASAAS_WEBHOOK_TOKEN=<token configurado no webhook Asaas>
```

O adaptador cria/reutiliza o cliente e a cobrança PIX no Asaas, busca o QR Code dinâmico e o código copia e cola e confirma pagamentos consultando a cobrança na API do provedor. Consulte os guias oficiais de [cobrança PIX dinâmica](https://docs.asaas.com/docs/cobrancas-via-pix) e [webhooks de cobrança](https://docs.asaas.com/docs/webhook-para-cobrancas). Configure no painel Asaas um webhook para `https://<seu-host>/api/v1/webhooks/pix`, com o mesmo token em `asaas-access-token`, habilitando `PAYMENT_CONFIRMED` e `PAYMENT_RECEIVED`. Em produção, use `https://api.asaas.com/v3`, as credenciais de produção e `PIX_PROVIDER=asaas`; o modo mock é recusado.

O vencimento informado pelo Asaas pode ser maior que o prazo de reserva local (`PIX_EXPIRA_MINUTOS`). A aplicação cancela a cobrança do provedor antes de liberar números/cartelas vencidos ou cancelados; se a cobrança já tiver sido paga, o webhook confirma o pedido normalmente. Teste primeiro com credenciais Sandbox. O schema adiciona a expiração do QR Code à tabela `pagamentos`; aplique o schema com `npx prisma db push` (o container já executa esse comando ao iniciar).

## SOLID aplicado

| Princípio | Onde |
|---|---|
| **S** | Cada service cuida de um assunto; `EncerramentoPedidoService` só libera reservas; validação fica em `Validador`. |
| **O** | `PedidoService` não conhece rifa/bingo/vaquinha: usa `EstrategiaPedido`. Novo jogo = nova estratégia registrada no container. |
| **L** | Qualquer `PixGateway` (mock ou real) e qualquer `EstrategiaPedido` são intercambiáveis. |
| **I** | Interfaces pequenas: `PixGateway` (4 métodos), `EstrategiaPedido` (3 métodos). |
| **D** | Services recebem repositórios, gateway e `TransactionRunner` por construtor; `repositories/container.ts` é o único lugar que instancia classes concretas. |

## Regras de negócio implementadas

**Pedido (rifa, bingo e vaquinha usam o mesmo `POST /pedidos`)**
- Preço e total são sempre calculados no servidor. O front só envia o valor livre da vaquinha (mín. R$ 5,00, máx. R$ 100.000,00).
- Reserva **atômica**: `UPDATE ... WHERE status = 'disponivel'` dentro de transação. Se qualquer item já estiver ocupado, nada é reservado e a API responde `409`.
- A reserva vale `PIX_EXPIRA_MINUTOS` (15). Depois disso o pedido vira `expirado` e os itens voltam ao estoque (job de 1 min + expiração sob demanda ao listar, reservar e consultar).
- Compra sem login: o participante `{nome, contato}` vira um `Cliente` (reaproveita por e-mail, ou por telefone + nome).
- O acesso ao pedido é pelo `X-Pedido-Token` (JWT com escopo próprio, 7 dias).
- Cancelar (`DELETE /pedidos/{id}`) só pendente; pedido pago devolve `409`.

**Webhook PIX (`POST /webhooks/pix`)**
- Só marca como pago com assinatura HMAC válida (`x-signature`, sobre o corpo bruto).
- Idempotente: reenvios não repetem o efeito (transições condicionais no banco).
- O valor pago precisa ser igual ao cobrado (`422` se divergir).
- Pagamento que chega depois da expiração fica como `pago_apos_expiracao` para estorno manual.

**Rifa**: números 1..N gerados na criação; sorteio informado pelo admin; ganhador é quem tem o número `vendido` (sem comprador, sem ganhador); não sorteia duas vezes.
**Bingo**: cartelas 3x5 geradas na criação (padrão B-I-N-G-O, 75 bolas); a 1ª bola fecha as vendas; bola não repete; concorrem só cartelas vendidas; quadra, linha e cartela cheia; cartela cheia encerra o bingo.
**Vaquinha**: doação nasce `pendente`; ao pagar, `valorArrecadado` sobe com incremento atômico; apoiadores listam só doações pagas; anônimo aparece como "Anônimo" e os demais como "Nome I." (LGPD).
**Exclusão de campanha**: `409` se houver pedido pago ou pendente.

## Endpoints

Base `/api/v1`. Erros: `{ "erro": { "codigo", "mensagem", "campos" } }`. Listas: `?pagina=1&limite=20` e `{ "dados": [], "total" }`.

Documentação Swagger: `http://localhost:3000/api-docs` (interface) e `http://localhost:3000/api-docs.json` (especificação OpenAPI).

Públicos: `GET /resumo`, `/rifas`, `/rifas/{id}`, `/rifas/{id}/numeros`, `/vaquinhas`, `/vaquinhas/{id}`, `/vaquinhas/{id}/apoiadores`, `/bingos`, `/bingos/{id}`, `/bingos/{id}/cartelas`, `/bingos/{id}/sorteio`; `POST /pedidos`, `GET|DELETE /pedidos/{id}`; `POST /webhooks/pix`.

Admin (JWT, papel `admin`): `POST|PATCH|DELETE /admin/rifas`, `POST /admin/rifas/{id}/sorteio`, `POST|PATCH|DELETE /admin/vaquinhas`, `POST|PATCH|DELETE /admin/bingos`, `POST /admin/bingos/{id}/numeros-sorteados`, `GET /admin/pedidos`, CRUD `/admin/clientes`.

## Testando o fluxo PIX com o mock

```bash
# 1) criar pedido de rifa
curl -X POST localhost:3000/api/v1/pedidos -H 'content-type: application/json' \
  -d '{"tipo":"rifa","campanhaId":1,"participante":{"nome":"Maria da Silva","contato":"(83) 99999-0000"},"numeros":[5,8]}'
# 2) simular o webhook (use o transacaoId do pagamento e o valor em centavos)
BODY='{"transacaoId":"<id>","valor":2000,"status":"pago"}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$PIX_WEBHOOK_SECRET" | awk '{print $2}')
curl -X POST localhost:3000/api/v1/webhooks/pix -H 'content-type: application/json' -H "x-signature: $SIG" -d "$BODY"
```
