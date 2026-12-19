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
  routes/        public.routes.ts, pagamentoRoutes.ts e admin.routes.ts
  middlewares/   auth (JWT) e erros
  utils/         AppError, validador, paginação, regras do bingo, etc.
  tests/         testes (node:test via tsx)
```

## Como rodar

```bash
cp .env.example .env          # ajuste DATABASE_URL e demais integrações
npm install
npx prisma migrate deploy
npm run dev
npm test
```

Configure `DATABASE_URL` com as credenciais do seu PostgreSQL. O exemplo não inclui usuário/senha padrão. Gere credenciais criptograficamente aleatórias e exclusivas para este ambiente com `npm run secrets:generate` e copie `JWT_SECRET`, `ADMIN_JWT_SECRET` e `PIX_WEBHOOK_SECRET` para o `.env`. Cada segredo deve permanecer privado, ter pelo menos 32 bytes e ser exclusivo por ambiente; `JWT_SECRET` e `ADMIN_JWT_SECRET` não devem ser iguais.

## Migrations do banco

As migrations versionadas são a fonte de verdade do schema. `prisma migrate deploy` aplica somente migrations pendentes; use `npx prisma migrate dev --name <descricao>` para criar uma migration durante o desenvolvimento. Não use `prisma db push` em produção.

A migration `20261217120000_initial_schema` cria o schema para bancos novos. A migration seguinte normaliza colunas JSONB de instalações antigas. Para um banco que já existe e ainda não tem histórico Prisma, faça backup e compare o schema real com o baseline antes de registrar a migration inicial como aplicada:

```bash
npx prisma migrate resolve --applied 20261217120000_initial_schema
npx prisma migrate deploy
```

Só execute o primeiro comando se as tabelas existentes já corresponderem ao baseline. A presença de tabelas, por si só, não é suficiente. Bancos legados com diferenças precisam de uma migração de compatibilidade revisada e testada em uma cópia antes de serem adotados; não execute `migrate deploy` nem marque o baseline como aplicado sem essa verificação.

Não há tabela de usuários nem endpoint de login administrativo nesta aplicação. Em produção, um emissor externo deve assinar tokens JWT com `HS256` usando o segredo compartilhado `ADMIN_JWT_SECRET`, e incluir `iss` igual a `ADMIN_JWT_ISSUER`, `aud` igual a `ADMIN_JWT_AUDIENCE`, `id` inteiro positivo, `papel: "admin"` e `exp`. O backend verifica assinatura, algoritmo, emissor, audiência e papel. O `ADMIN_JWT_SECRET` deve ser compartilhado de forma segura com o emissor, nunca com o navegador. `JWT_SECRET` é separado e usado para tokens de consulta de pedidos. `npm run token:admin` só emite token de desenvolvimento e é recusado em produção.

## CORS do frontend

Em desenvolvimento, a API permite por padrão `http://localhost:3001`, `http://127.0.0.1:3001`, `http://localhost:5173` e `http://127.0.0.1:5173`. Configure `CORS_ORIGIN` com uma lista de origens separadas por vírgula para usar outras portas ou o domínio publicado do frontend. Use `*` sozinho para permitir qualquer origem:

```env
CORS_ORIGIN=*
```

`*` só é aceito fora de produção. Em produção, `CORS_ORIGIN` é obrigatório, deve listar origens HTTPS explícitas e a API recusa origens HTTP e o curinga. CORS não substitui autenticação/autorização. Informe somente protocolo, host e porta, sem caminho. O CORS libera `Authorization` e `X-Pedido-Token`, mas não cookies/credenciais cross-site.

## Docker Compose

O Compose sobe somente o backend e o PostgreSQL; o frontend Next.js precisa ser publicado separadamente com `NEXT_PUBLIC_API_URL` apontando para a URL pública HTTPS da API. A API fica vinculada a `127.0.0.1:3000`, destinada a um reverse proxy TLS no mesmo host; não exponha a porta diretamente à internet. Configure `TRUST_PROXY_HOPS` conforme o número de proxies confiáveis (1 para um proxy local). O proxy deve terminar TLS, encaminhar `X-Forwarded-Proto` corretamente e aplicar HSTS.

Configure `DB_PASSWORD` (use apenas letras, números ou caracteres URL-unreserved `-._~`, pois a senha é interpolada diretamente na URL do PostgreSQL), `JWT_SECRET`, `ADMIN_JWT_SECRET`, `ADMIN_JWT_ISSUER`, `ADMIN_JWT_AUDIENCE`, `PIX_WEBHOOK_SECRET`, `PIX_PROVIDER=asaas`, `ASAAS_API_URL`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN` e `CORS_ORIGIN` no arquivo `.env` antes de iniciar. `CORS_ORIGIN` deve conter somente origens HTTPS confiáveis separadas por vírgulas; substitua o valor de desenvolvimento do `.env.example` pela origem HTTPS do frontend. Não coloque credenciais no frontend nem as registre em logs.

```bash
docker compose up --build
```

O container aplica `prisma migrate deploy` antes de iniciar a API. Isso funciona diretamente em um volume PostgreSQL novo. Para volume existente sem histórico de migrations, siga primeiro o procedimento de adoção descrito acima; o container não faz baseline automático.

O healthcheck do Compose consulta `/api/v1/health` para verificar se o processo da API responde; ele não substitui monitoramento da conexão ao banco ou do Asaas. A API limita, por padrão, 600 requisições gerais e 10 criações de pedido por IP a cada 15 minutos; `/health` não consome o limite geral. Atrás de proxy, configure corretamente `TRUST_PROXY_HOPS` para que os limites usem o IP do cliente, não o do proxy.

### Backup local do PostgreSQL

Após iniciar o Compose, gere um dump custom-format em `Backend-jogos/backups` com `npm run db:backup`. O script grava primeiro um arquivo temporário, só publica o dump se `pg_dump` terminar com sucesso e o diretório `backups` é ignorado pelo Git. O dump contém dados pessoais; restrinja o acesso ao host e use criptografia de disco. Este backup fica no mesmo host/volume e **não protege contra perda do host**; antes de produção, copie-o para armazenamento externo ou prefira backups gerenciados. Faça testes periódicos de restauração em uma base separada.

## Pagamentos PIX

Em desenvolvimento, `PIX_PROVIDER=mock` mantém o fluxo de testes sem movimentar dinheiro. Para criar cobranças PIX dinâmicas reais no Asaas, configure no `.env`:

```env
PIX_PROVIDER=asaas
ASAAS_API_URL=https://api-sandbox.asaas.com/v3
ASAAS_API_KEY=<chave da conta Sandbox>
ASAAS_WEBHOOK_TOKEN=<token configurado no webhook Asaas>
```

O adaptador cria/reutiliza o cliente e a cobrança PIX no Asaas, busca o QR Code dinâmico e o código copia e cola e confirma pagamentos consultando a cobrança na API do provedor. Consulte os guias oficiais de [cobrança PIX dinâmica](https://docs.asaas.com/docs/cobrancas-via-pix) e [webhooks de cobrança](https://docs.asaas.com/docs/webhook-para-cobrancas). Configure no painel Asaas um webhook para `https://<seu-host>/api/v1/webhooks/pix`, com o mesmo token em `asaas-access-token`, habilitando `PAYMENT_CONFIRMED` e `PAYMENT_RECEIVED`. Em produção, use `https://api.asaas.com/v3`, as credenciais de produção e `PIX_PROVIDER=asaas`; o modo mock é recusado.

O vencimento informado pelo Asaas pode ser maior que o prazo de reserva local (`PIX_EXPIRA_MINUTOS`). A aplicação cancela a cobrança do provedor antes de liberar números/cartelas vencidos ou cancelados; se a cobrança já tiver sido paga, o webhook confirma o pedido normalmente. Teste primeiro com credenciais Sandbox. A coluna de expiração do QR Code e o restante do schema são aplicados pelas migrations versionadas.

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
- Com `PIX_PROVIDER=asaas`, o total do pedido precisa ser de pelo menos R$ 5,00; valores menores são rejeitados antes de salvar o pedido ou chamar o provedor.
- Reserva **atômica**: `UPDATE ... WHERE status = 'disponivel'` dentro de transação. Se qualquer item já estiver ocupado, nada é reservado e a API responde `409`.
- A reserva vale `PIX_EXPIRA_MINUTOS` (15). Depois disso o pedido vira `expirado` e os itens voltam ao estoque (job de 1 min + expiração sob demanda ao listar, reservar e consultar).
- Compra sem login: o participante `{nome, contato, cpf}` vira um `Cliente`; o CPF é obrigatório e validado (reaproveita por e-mail, ou por telefone + nome). Se o cadastro já tiver CPF diferente, o pedido é rejeitado sem sobrescrever o dado existente.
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

`GET /resumo` fornece os indicadores públicos usados pela página inicial: valores monetários em centavos, contagem de campanhas ativas e uma vaquinha em destaque.

Documentação Swagger: `http://localhost:3000/api-docs` (interface) e `http://localhost:3000/api-docs.json` (especificação OpenAPI). A API aplica headers de segurança, com política CSP desabilitada somente para manter a interface Swagger funcional.

`GET /pagamentos/configuracao` retorna o provedor selecionado e o estado da conta como `nao_verificada` quando Asaas está selecionado. Não consulta a conta nem garante que exista chave Pix ativa. Se o Asaas rejeitar a geração do QR Code por falta de chave de recebimento, o checkout informa a ação necessária; cadastre a chave no painel da conta e tente novamente.

Públicos: `GET /resumo`, `/rifas`, `/rifas/{id}`, `/rifas/{id}/numeros`, `/vaquinhas`, `/vaquinhas/{id}`, `/vaquinhas/{id}/apoiadores`, `/bingos`, `/bingos/{id}`, `/bingos/{id}/cartelas`, `/bingos/{id}/sorteio`; `POST /pedidos`, `GET|DELETE /pedidos/{id}`; `POST /webhooks/pix`.

Admin (JWT, papel `admin`): `POST|PATCH|DELETE /admin/rifas`, `POST /admin/rifas/{id}/sorteio`, `POST|PATCH|DELETE /admin/vaquinhas`, `POST|PATCH|DELETE /admin/bingos`, `POST /admin/bingos/{id}/numeros-sorteados`, `GET /admin/pedidos`, CRUD `/admin/clientes`.

Rotas e controllers antigos de demonstração, que não eram registrados na aplicação atual, foram removidos. As rotas suportadas são montadas pelo `src/server.ts` e `src/routes/index.ts`.

## Testando o fluxo PIX com o mock

```bash
# 1) criar pedido de rifa
curl -X POST localhost:3000/api/v1/pedidos -H 'content-type: application/json' \
  -d '{"tipo":"rifa","campanhaId":1,"participante":{"nome":"Maria da Silva","contato":"(83) 99999-0000","cpf":"529.982.247-25"},"numeros":[5,8]}'
# 2) simular o webhook (use o transacaoId do pagamento e o valor em centavos)
BODY='{"transacaoId":"<id>","valor":2000,"status":"pago"}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$PIX_WEBHOOK_SECRET" | awk '{print $2}')
curl -X POST localhost:3000/api/v1/webhooks/pix -H 'content-type: application/json' -H "x-signature: $SIG" -d "$BODY"
```
