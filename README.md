## Identificação da Equipe

Disciplina: Programação para Dispositivos Móveis

Período: 2026.2

Projeto: InflowMarket Mobile — Gestão simplificada para feirantes e pequenos comerciantes

Equipe: Individual — sem número de equipe

| Nome completo | Matrícula | Turma | Turno | GitHub |
|---|---|---|---|---|
| João Guilherme Pinto Souza do Nascimento | 608584 | Não informado | Não informado | [@Joao-GuilhermeS](https://github.com/Joao-GuilhermeS) |

### Descrição do projeto

Feirantes e pequenos comerciantes precisam organizar catálogo, reposições, vendas e recebimentos em um só lugar. O aplicativo permite manter produtos, fornecedores e clientes; registrar entradas que atualizam o estoque; lançar vendas com baixa de estoque; acompanhar contas a receber; registrar pagamentos e cobranças; processar devoluções; ajustar estoque; consultar relatórios e histórico; e compartilhar o romaneio de uma venda. Usuários demonstram perfis de gerente e vendedor, sem autenticação. O painel reúne indicadores da operação.

### API REST

**Tecnologias:** JavaScript, Node.js 22.13+, Express e SQLite local. O módulo `node:sqlite` usa um banco relacional no servidor. As entidades cobrem catálogo, estoque, clientes, usuários demonstrativos, vendas, pagamentos, cobranças, devoluções e histórico.

**Execução:** requer Node.js 22.13+ e npm. Execute `cd api`, `npm install` e `npm run dev`. O banco é criado em `api/data/inflowmarket.db`; a variável opcional `PORT` define a porta (padrão 3000).

**Entidades e relações:** uma entrada relaciona fornecedor, produto e quantidade; uma venda relaciona cliente opcional, produtos e quantidades; pagamentos são aplicados às vendas em aberto; devoluções apontam para itens vendidos. Entradas, vendas, recebimentos, devoluções e ajustes de estoque usam transações.

**Endpoints:** produtos, fornecedores, clientes e usuários possuem `GET`, `POST`, `PUT` e `DELETE`; entradas também possuem CRUD; vendas, cobranças, devoluções, ajustes de estoque, histórico e relatórios disponibilizam consulta e operações de registro conforme o módulo. Todos usam JSON, validação e respostas HTTP apropriadas. Consulte a lista completa em [api/README.md](api/README.md).

**Validações:** nome e unidade obrigatórios; textos limitados; identificadores inteiros positivos; quantidade de estoque não negativa; quantidade de entrada maior que zero; fornecedor e produto devem existir. Respostas de erro incluem código e mensagem em JSON.

**Status HTTP:** `200` consulta, atualização e exclusão; `201` criação; `400` JSON ou campo inválido; `404` rota, cadastro ou vínculo não encontrado; `409` conflito com cadastro relacionado; `500` falha inesperada.

**Persistência:** o servidor grava no arquivo SQLite. O aplicativo mantém no SQLite do dispositivo cópias sincronizadas de produtos, fornecedores, entradas, clientes, usuários, vendas, itens vendidos, contas, pagamentos, cobranças, devoluções, ajustes e histórico. Os serviços consultam a API e recorrem aos dados locais quando a rede não está disponível.

### Aplicação mobile

Tecnologia: React Native com Expo e JavaScript. A interface inclui visão geral, produtos, fornecedores, entradas, clientes, usuários demonstrativos, PDV, vendas, financeiro, cobranças, devoluções, ajustes de estoque, relatórios, histórico e romaneios. Cadastros principais permitem consulta, criação, edição e exclusão; as outras telas implementam seus registros e consultas essenciais. As telas não executam SQL: o app mobile segue MVC, com View → Controller → Model → SQLite; a integração REST usa o cliente HTTP como infraestrutura.

**Protótipo (5 telas):** [abrir o wireframe de visão geral, produtos, entrada, PDV e financeiro](docs/prototipo/index.html). O wireframe mostra o fluxo e os endpoints correspondentes.

**Executar o app:** instale a API seguindo [api/README.md](api/README.md). Depois entre em `mobile`, execute `npm install`, crie `mobile/.env` com base em [mobile/.env.example](mobile/.env.example) e ajuste `EXPO_PUBLIC_API_URL` para a API. Android Emulator pode usar `http://10.0.2.2:3000`; telefone físico usa o IP local do computador. Inicie com `npx expo start` e abra no Expo Go ou em emulador compatível. Consulte [mobile/README.md](mobile/README.md) para o roteiro resumido.

### Organização Git

**Repositório de entrega:** [Joao-GuilhermeS/InflowMarket-mobile](https://github.com/Joao-GuilhermeS/InflowMarket-mobile).

**Branches:** `main` representa a entrega estável; `develop` integra o trabalho; `feature/*` contém etapas específicas. `feature/javascript-sqlite` registra a migração para a stack acadêmica; `feature/core-inventory-flow` contém catálogo e estoque; `feature/sales-customer-finance` desenvolve vendas e financeiro; `feature/operations-and-history` contém cobranças, devoluções, ajustes, relatórios e histórico. As branches de entrega estão publicadas no GitHub.

**Contribuições:** o histórico antigo do SaaS foi mantido como histórico herdado. Os commits da atividade identificam a pessoa autora das alterações novas. O projeto é individual e não possui número de equipe; turma e turno não foram informados.

**Situação das etapas:** os artefatos técnicos da Etapa 1 estão organizados neste repositório, mas o prazo da atividade foi perdido e a apresentação dessa etapa ainda será realizada. A Etapa 2 é desenvolvida como continuação, com a API e o aplicativo mobile integrados. A existência dos artefatos não significa que a entrega ou apresentação da Etapa 1 tenha sido submetida ou avaliada.

**Escopo, critérios e progresso:** [docs/ADAPTACAO-MOBILE-2026-2.md](docs/ADAPTACAO-MOBILE-2026-2.md).

**Roteiro da apresentação (até 15 min):** [docs/roteiro-apresentacao-15min.md](docs/roteiro-apresentacao-15min.md).
