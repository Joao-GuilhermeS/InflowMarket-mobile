## Identificação da Equipe

Disciplina: Programação para Dispositivos Móveis

Período: 2026.2

Projeto: InflowMarket Mobile — Gestão simplificada para feirantes e pequenos comerciantes

Equipe: [informar número da equipe]

| Nome completo | Matrícula | Turma | Turno | GitHub |
|---|---|---|---|---|
| [informar nome completo] | [informar matrícula] | [informar turma] | [informar turno] | [@Joao-GuilhermeS](https://github.com/Joao-GuilhermeS) |

### Descrição do projeto

Feirantes e pequenos comerciantes precisam organizar catálogo, reposições, vendas e recebimentos em um só lugar. O aplicativo permite manter produtos, fornecedores e clientes; registrar entradas que atualizam o estoque; lançar vendas com baixa de estoque; consultar o histórico; acompanhar contas a receber; registrar pagamentos; e compartilhar o romaneio de uma venda. Usuários podem ser cadastrados para demonstrar perfis de gerente e vendedor, sem autenticação. O painel reúne indicadores do estoque, das reposições, das vendas e dos valores em aberto.

### API REST

**Tecnologias:** JavaScript, Node.js 22.13+, Express e SQLite local. O módulo `node:sqlite` usa um banco relacional no servidor. As entidades cobrem produtos, fornecedores, entradas, clientes, usuários demonstrativos, vendas, itens de venda, pagamentos e aplicações de pagamento.

**Execução:** requer Node.js 22.13+ e npm. Execute `cd api`, `npm install` e `npm run dev`. O banco é criado em `api/data/inflowmarket.db`; a variável opcional `PORT` define a porta (padrão 3000).

**Entidades e relações:** uma entrada relaciona fornecedor, produto e quantidade; uma venda relaciona cliente opcional, produtos e quantidades; pagamentos podem ser aplicados às vendas de um cliente em aberto. As operações que alteram estoque e os recebimentos usam transações.

**Endpoints:** produtos, fornecedores, clientes e usuários possuem `GET`, `POST`, `PUT` e `DELETE`; entradas possuem `GET`, `POST`, `PUT` e `DELETE`; vendas e romaneios possuem `GET`, e vendas também `POST`; financeiro consulta contas e pagamentos, e registra recebimentos em `POST /api/financeiro/pagamentos`. Todos usam JSON, validação e respostas HTTP apropriadas. Consulte a lista completa e os exemplos em [api/README.md](api/README.md).

**Validações:** nome e unidade obrigatórios; textos limitados; identificadores inteiros positivos; quantidade de estoque não negativa; quantidade de entrada maior que zero; fornecedor e produto devem existir. Respostas de erro incluem código e mensagem em JSON.

**Status HTTP:** `200` consulta, atualização e exclusão; `201` criação; `400` JSON ou campo inválido; `404` rota, cadastro ou vínculo não encontrado; `409` conflito com cadastro relacionado; `500` falha inesperada.

**Persistência:** o servidor grava no arquivo SQLite. O aplicativo mantém no SQLite do dispositivo cópias sincronizadas de produtos, fornecedores, entradas, clientes, usuários, vendas, itens vendidos, contas e pagamentos. Os serviços consultam a API e recorrem aos dados locais quando a rede não está disponível.

### Aplicação mobile

Tecnologia: React Native com Expo e JavaScript. A interface inclui visão geral, produtos, fornecedores, entradas, clientes, usuários, PDV, histórico de vendas, financeiro e romaneios. Cadastros principais permitem consulta, criação, edição e exclusão. Vendas e pagamentos são registrados no app e atualizados no histórico e nos indicadores. As telas não executam SQL: a estrutura segue View → Service → Repository → SQLite.

**Protótipo (5 telas):** [abrir o wireframe de visão geral, produtos, entrada, PDV e financeiro](docs/prototipo/index.html). O wireframe mostra o fluxo e os endpoints correspondentes.

**Executar o app:** instale a API seguindo [api/README.md](api/README.md). Depois entre em `mobile`, execute `npm install`, crie `mobile/.env` com base em [mobile/.env.example](mobile/.env.example) e ajuste `EXPO_PUBLIC_API_URL` para a API. Android Emulator pode usar `http://10.0.2.2:3000`; telefone físico usa o IP local do computador. Inicie com `npx expo start` e abra no Expo Go ou em emulador compatível. Consulte [mobile/README.md](mobile/README.md) para o roteiro resumido.

### Organização Git

**Repositório de entrega:** [Joao-GuilhermeS/InflowMarket-mobile](https://github.com/Joao-GuilhermeS/InflowMarket-mobile).

**Branches:** `main` representa a entrega estável; `develop` integra o trabalho; `feature/*` contém etapas específicas. `feature/javascript-sqlite` registra a migração para a stack acadêmica; `feature/core-inventory-flow` contém catálogo e estoque; `feature/sales-customer-finance` desenvolve cadastros comerciais, vendas e financeiro. As branches existem localmente; a sincronização da adaptação com o GitHub ainda depende de credenciais de escrita disponíveis no ambiente.

**Contribuições:** o histórico antigo do SaaS foi mantido como histórico herdado. Os commits da atividade identificam as alterações novas e seus autores. A identificação completa da equipe e a divisão de contribuições devem ser preenchidas quando os dados de todos os integrantes forem incluídos.

**Escopo, critérios e progresso:** [docs/ADAPTACAO-MOBILE-2026-2.md](docs/ADAPTACAO-MOBILE-2026-2.md).
