# Backend – Plataforma de Jogos Beneficentes | Casa São Domingos Sávio

## Sobre o Projeto

Este repositório contém o **Back-end de uma plataforma digital desenvolvida para a Casa São Domingos Sávio**, localizada em Campina Grande – PB.

A aplicação tem como principal finalidade desenvolver e disponibilizar jogos e campanhas beneficentes on-line, proporcionando novas formas de arrecadação de recursos para a instituição.

Por meio da plataforma, serão disponibilizadas diferentes modalidades de ações beneficentes, como:

- **Rifas on-line:** campanhas com números e sorteios para arrecadação de recursos.
- **Bingos beneficentes:** jogos destinados à participação do público e à captação de doações.
- **Leilões beneficentes:** disponibilização de itens para lances, com valores destinados à instituição.
- **Vaquinhas on-line:** campanhas de arrecadação colaborativa, permitindo que pessoas contribuam financeiramente com a causa.

O sistema busca unir tecnologia, entretenimento e solidariedade, facilitando a participação da comunidade nas iniciativas beneficentes da Casa São Domingos Sávio.

## Objetivo do Projeto

Desenvolver uma API responsável por gerenciar as funcionalidades da plataforma, permitindo o cadastro, processamento e armazenamento das informações relacionadas aos jogos, campanhas, participantes e arrecadações.

O projeto busca oferecer uma solução tecnológica que contribua para:

- Facilitar a organização de campanhas beneficentes.
- Ampliar as possibilidades de arrecadação da instituição.
- Promover a participação da comunidade em ações solidárias.
- Centralizar o gerenciamento das informações.
- Proporcionar uma estrutura segura e organizada para o funcionamento da aplicação.

## Tecnologias Utilizadas

- **Node.js:** ambiente de execução JavaScript.
- **JavaScript:** linguagem utilizada no desenvolvimento.
- **Express.js:** framework para criação de APIs REST.
- **Prisma ORM:** ferramenta para comunicação e gerenciamento do banco de dados.
- **PostgreSQL:** sistema de gerenciamento de banco de dados, caso adotado no projeto.

## Estrutura do Projeto

```text
Backend-jogos/
│
├── prisma/
│   └── schema.prisma
│
├── src/
│   ├── controllers/
│   ├── docs/
│   ├── routes/
│   └── services/
│
├── node_modules/
│
├── package.json
├── package-lock.json
└── README.md
```

## Como executar o projeto

### 1. Pré-requisitos

- Node.js instalado.
- npm instalado.
- Git instalado.
- Banco de dados configurado.

### 2. Clonar o repositório

```bash
git clone URL_DO_REPOSITORIO
```

### 3. Acessar a pasta do projeto

```bash
cd Backend-jogos
```

### 4. Instalar as dependências

```bash
npm install
```

### 5. Configurar as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto e configure as variáveis necessárias.

Exemplo:

```env
DATABASE_URL="SUA_URL_DE_CONEXAO"
```

### 6. Gerar o Prisma Client

```bash
npx prisma generate
```

### 7. Executar a aplicação

Utilize o comando de execução definido no arquivo `package.json`.

## Organização do Código

O projeto possui uma estrutura organizada em diretórios para facilitar a manutenção e evolução do sistema:

- **controllers:** responsáveis por receber e tratar as requisições.
- **routes:** responsáveis por definir os caminhos e endpoints da API.
- **services:** responsáveis pelas regras de negócio.
- **docs:** diretório destinado à documentação do sistema.
- **prisma:** contém o esquema relacionado ao banco de dados.

## Público-alvo

A plataforma é destinada à **Casa São Domingos Sávio – Campina Grande/PB**, tendo como propósito apoiar suas iniciativas de arrecadação beneficente por meio de recursos tecnológicos.

A solução pretende aproximar a instituição da comunidade, incentivando a solidariedade e facilitando a participação em rifas, bingos, leilões e vaquinhas on-line.

## Desenvolvimento

Este projeto encontra-se em desenvolvimento e poderá receber novas funcionalidades, melhorias e atualizações conforme as necessidades da instituição e a evolução da plataforma.

## Licença

A licença e as condições de utilização deste projeto deverão ser definidas pelos responsáveis pelo desenvolvimento.

---

**Tecnologia a serviço da solidariedade!**

Projeto desenvolvido com finalidade social e tecnológica para a Casa São Domingos Sávio – Campina Grande/PB.