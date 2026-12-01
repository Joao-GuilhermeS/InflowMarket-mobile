## Identificação da Equipe

Disciplina: Programação para Dispositivos Móveis

Período: 2026.2

Projeto: InflowMarket Mobile — Gestão de estoque para feirantes

Equipe: [informar número da equipe]

| Nome completo | Matrícula | Turma | Turno | GitHub |
|---|---|---|---|---|
| [informar nome completo] | [informar matrícula] | [informar turma] | [informar turno] | [@Joao-GuilhermeS](https://github.com/Joao-GuilhermeS) |

### Descrição do projeto

Feirantes e pequenos comerciantes precisam registrar produtos e reposições de estoque sem depender de anotações separadas. Neste projeto, o responsável pela banca cadastra um fornecedor, inclui os produtos que vende e registra uma compra recebida. A entrada relaciona fornecedor e produto, aumenta a quantidade em estoque e fica disponível no histórico. O aplicativo também apresenta um resumo de produtos, fornecedores, itens com estoque baixo e reposições. As demais telas do InflowMarket original permanecem na navegação como contexto do produto; o fluxo acadêmico implementado nesta versão concentra-se no catálogo e na reposição.

### API REST

**Tecnologias:** JavaScript, Node.js 22.13+, Express e SQLite local. O módulo `node:sqlite` usa o banco relacional do Node.js; as tabelas relacionadas são `fornecedores`, `entradas`, `itens_entrada` e `produtos`.

**Execução:** requer Node.js 22.13+ e npm. Execute `cd api`, `npm install` e `npm run dev`. O banco é criado em `api/data/inflowmarket.db`; a variável opcional `PORT` define a porta (padrão 3000).

**Entidades:** `produtos` (nome, descrição, unidade, quantidade em estoque, ativo); `fornecedores` (nome, telefone, e-mail); `entradas` (data, fornecedor); `itens_entrada` (entrada, produto, quantidade). Cada entrada aponta para um fornecedor e possui um item relacionado a produto.

**Endpoints:** `GET /api/health`; `GET|POST /api/produtos`; `GET|PUT|DELETE /api/produtos/:id`; `GET|POST /api/fornecedores`; `GET|PUT|DELETE /api/fornecedores/:id`; `GET|POST /api/entradas`; `PUT|DELETE /api/entradas/:id`. Todos recebem ou retornam JSON. Exemplo de cadastro: `POST /api/produtos` com `{"nome":"Tomate","unidade":"kg","quantidade_estoque":12}` retorna `201` com o produto em `data`. Exemplo de reposição: `POST /api/entradas` com `{"fornecedor_id":1,"produto_id":1,"quantidade":8}` registra a relação em uma transação e atualiza o estoque.

**Validações:** nome e unidade obrigatórios; textos limitados; identificadores inteiros positivos; quantidade de estoque não negativa; quantidade de entrada maior que zero; fornecedor e produto devem existir. Respostas de erro incluem código e mensagem em JSON.

**Status HTTP:** `200` consulta, atualização e exclusão; `201` criação; `400` JSON ou campo inválido; `404` rota, cadastro ou vínculo não encontrado; `409` conflito com cadastro relacionado; `500` falha inesperada.

**Persistência:** o servidor grava no arquivo SQLite, usa chaves estrangeiras e transação na entrada de mercadoria. O aplicativo mantém cópias locais de produtos, fornecedores e entradas no SQLite do dispositivo.

### Aplicação mobile

Tecnologia: React Native com Expo e JavaScript. A navegação foi planejada para visão geral, produtos, entradas, fornecedores e os demais módulos do sistema original. O fluxo acadêmico de produtos, fornecedores e entradas possui consulta, cadastro, edição e exclusão pela interface; a tela de resumo consulta os mesmos dados da API. A camada mobile separa telas (View), serviços, repositórios e banco SQLite.

**Protótipo (3 telas):** [abrir o wireframe de visão geral, produtos e entrada](docs/prototipo/index.html). O wireframe mostra o fluxo e os endpoints correspondentes.

**Executar o app:** instale a API seguindo [api/README.md](api/README.md). Depois entre em `mobile`, execute `npm install`, crie `mobile/.env` com base em [mobile/.env.example](mobile/.env.example) e ajuste `EXPO_PUBLIC_API_URL` para a API. Android Emulator pode usar `http://10.0.2.2:3000`; telefone físico usa o IP local do computador. Inicie com `npx expo start` e abra no Expo Go ou em emulador compatível. Consulte [mobile/README.md](mobile/README.md) para o roteiro resumido.

### Organização Git

**Repositório de entrega:** [Joao-GuilhermeS/InflowMarket-mobile](https://github.com/Joao-GuilhermeS/InflowMarket-mobile).

**Branches:** `main` representa a entrega estável; `develop` integra o trabalho; `feature/*` contém etapas específicas. A branch `feature/javascript-sqlite` registra a migração do projeto para a stack acadêmica; `feature/core-inventory-flow` contém a interface e o fluxo demonstrável de estoque. As branches existem localmente; a sincronização da adaptação com o GitHub ainda depende de credenciais de escrita disponíveis no ambiente.

**Contribuições:** o histórico antigo do SaaS foi mantido como histórico herdado. Os commits da atividade identificam as alterações novas e seus autores. A identificação completa da equipe e a divisão de contribuições devem ser preenchidas quando os dados de todos os integrantes forem incluídos.

**Escopo, critérios e progresso:** [docs/ADAPTACAO-MOBILE-2026-2.md](docs/ADAPTACAO-MOBILE-2026-2.md).
