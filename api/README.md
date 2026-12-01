# API InflowMarket

API REST para o aplicativo React Native. O servidor usa Node.js, Express e o banco SQLite nativo do Node.js. Não precisa de conta ou serviço externo.

## Requisitos e execução

- Node.js 22.13 ou superior (`node:sqlite`)
- npm

```bash
cd api
npm install
npm run dev
```

A API inicia em `http://localhost:3000`. O banco é criado automaticamente em `api/data/inflowmarket.db` e continua salvo após reiniciar o servidor. Defina `PORT` se precisar alterar a porta.

## Entidades e relações

- `produtos`: nome, descrição, unidade, quantidade em estoque e ativo.
- `fornecedores`: nome, telefone e e-mail.
- `entradas`: data e fornecedor responsável.
- `itens_entrada`: produto e quantidade da reposição.
- `clientes`: nome e formas de contato.
- `usuarios`: nome, e-mail, perfil demonstrativo (`GERENTE` ou `VENDEDOR`) e ativo. Não há autenticação nesta versão.
- `vendas` e `itens_venda`: venda, cliente opcional, produtos, quantidades, preços e vencimento.
- `pagamentos` e `pagamento_aplicacoes`: recebimentos e distribuição do valor entre vendas em aberto.
- `cobrancas`: contatos registrados com clientes sobre valores devidos.
- `devolucoes` e `itens_devolucao`: itens devolvidos, quantidade, valor e motivo.
- `ajustes_estoque`: correções manuais de quantidade com responsável e motivo.
- `historico`: eventos relevantes de estoque, vendas, recebimentos, cobranças e devoluções.

Uma entrada pertence a um fornecedor e relaciona um produto por meio de `itens_entrada`. Criar, editar ou excluir uma entrada altera o estoque na mesma transação SQLite. Uma venda contém itens, valida e reduz o estoque em uma transação. O recebimento de cliente é aplicado às contas mais antigas primeiro.

Uma devolução registra o motivo e os itens, reintegra a quantidade ao estoque e reduz o valor da venda; eventual estorno financeiro é feito fora do sistema. Ajustes de estoque registram a variação e não podem deixar a quantidade negativa. Cobranças guardam a observação e o responsável pelo contato.

## Endpoints

| Método | Caminho | Finalidade |
| --- | --- | --- |
| GET | `/api/health` | Conferir se o servidor está ativo |
| GET | `/api/produtos` | Listar produtos |
| POST | `/api/produtos` | Cadastrar produto |
| GET | `/api/produtos/:id` | Consultar um produto |
| PUT | `/api/produtos/:id` | Atualizar produto |
| DELETE | `/api/produtos/:id` | Excluir produto |
| GET | `/api/fornecedores` | Listar fornecedores |
| POST | `/api/fornecedores` | Cadastrar fornecedor |
| GET | `/api/fornecedores/:id` | Consultar fornecedor |
| PUT | `/api/fornecedores/:id` | Atualizar fornecedor |
| DELETE | `/api/fornecedores/:id` | Excluir fornecedor sem entradas relacionadas |
| GET | `/api/entradas` | Listar reposições com fornecedor, produto e quantidade |
| POST | `/api/entradas` | Registrar reposição e somar ao estoque |
| PUT | `/api/entradas/:id` | Alterar reposição e recalcular o estoque |
| DELETE | `/api/entradas/:id` | Remover reposição e reverter o estoque |
| GET / POST | `/api/clientes` | Listar ou cadastrar clientes |
| GET / PUT / DELETE | `/api/clientes/:id` | Consultar, atualizar ou excluir cliente |
| GET / POST | `/api/usuarios` | Listar ou cadastrar usuário demonstrativo |
| GET / PUT / DELETE | `/api/usuarios/:id` | Consultar, atualizar ou excluir usuário |
| GET / POST | `/api/vendas` | Listar vendas ou registrar venda com itens |
| GET | `/api/vendas/:id` | Consultar venda com itens, saldo e estado |
| GET | `/api/financeiro` | Consultar contas a receber e total em aberto |
| GET | `/api/financeiro/pagamentos` | Consultar pagamentos registrados |
| POST | `/api/financeiro/pagamentos` | Registrar recebimento e aplicar às contas do cliente |
| GET | `/api/romaneios` | Listar vendas disponíveis para separação |
| GET | `/api/romaneios/:id` | Consultar itens e dados de um romaneio |
| GET / POST | `/api/cobrancas` | Listar ou registrar contatos de cobrança |
| GET / POST | `/api/devolucoes` | Listar ou registrar devolução de item vendido |
| GET | `/api/estoque/movimentacoes` | Consultar ajustes manuais de estoque |
| POST | `/api/estoque/ajustes` | Ajustar estoque com motivo e responsável |
| GET | `/api/historico` | Consultar até 100 eventos recentes |
| GET | `/api/relatorios/resumo` | Consultar indicadores gerais da operação |

As rotas de sucesso e erro usam JSON no formato `{ "data": ... }` e `{ "error": ... }`.

## Exemplos de entrada e saída

### Produtos

`POST /api/produtos` recebe:

```json
{"nome":"Tomate","descricao":"Tomate italiano","unidade":"kg","quantidade_estoque":12}
```

Retorna `201 Created`:

```json
{"data":{"id":1,"nome":"Tomate","descricao":"Tomate italiano","unidade":"kg","quantidade_estoque":12,"ativo":true}}
```

`GET /api/produtos` retorna `200 OK` e uma lista no mesmo formato dentro de `data`. `PUT /api/produtos/1` recebe os campos atualizados no mesmo formato; `DELETE /api/produtos/1` retorna `200 OK` com `{ "data": { "id": 1, "removido": true } }`.

### Fornecedores

`POST /api/fornecedores` recebe:

```json
{"nome":"Sítio Boa Colheita","telefone":"85999990000","email":"contato@exemplo.com"}
```

Retorna `201 Created` com o fornecedor em `data`. `GET`, `PUT` e `DELETE /api/fornecedores/:id` consultam, atualizam ou removem o cadastro. Um fornecedor relacionado a entradas não pode ser excluído; a API retorna `409 Conflict`.

### Entradas de mercadoria

Depois de cadastrar um fornecedor e um produto, `POST /api/entradas` recebe:

```json
{"fornecedor_id":1,"produto_id":1,"quantidade":8}
```

Retorna `201 Created`:

```json
{"data":{"id":1,"criada_em":"2026-12-01 12:00:00","fornecedor_id":1,"produto_id":1,"fornecedor":"Sítio Boa Colheita","produto":"Tomate","quantidade":8}}
```

`GET /api/entradas` retorna essa relação para o histórico. `PUT /api/entradas/1` recebe os campos `fornecedor_id`, `produto_id` e `quantidade` para substituir a reposição; `DELETE /api/entradas/1` remove a entrada e reduz novamente o estoque.

### Clientes, venda e recebimento

`POST /api/clientes` recebe, por exemplo, `{"nome":"Ana Lima","telefone":"85999990000"}`. Para registrar uma venda imediata, `POST /api/vendas` recebe `{"cliente_id":1,"forma_pagamento":"PIX","prazo_dias":0,"itens":[{"produto_id":1,"quantidade":2,"preco_unitario":8.5}]}`. A venda baixa duas unidades, registra o pagamento imediato e retorna o total e os itens.

Para uma venda a prazo, use `forma_pagamento:"PRAZO"`, prazo de 1 a 90 dias e um cliente. `GET /api/financeiro` lista os saldos em aberto. `POST /api/financeiro/pagamentos` recebe `{"cliente_id":1,"valor":10,"forma":"PIX"}`; o servidor aplica o recebimento às vendas mais antigas e retorna as aplicações efetuadas. `/api/romaneios/:id` expõe os itens para separação.

`POST /api/devolucoes` recebe `{"venda_id":1,"item_venda_id":1,"quantidade":1,"motivo":"Produto avariado","responsavel":"Gerente"}`. A rota confere quanto ainda pode ser devolvido, reintegra o estoque e atualiza o valor da venda em transação. Para correções, `POST /api/estoque/ajustes` recebe `{"produto_id":1,"variacao":-2,"motivo":"Contagem física","responsavel":"Gerente"}`. `POST /api/cobrancas` registra cliente, venda opcional, responsável e observação. Esses eventos aparecem em `GET /api/historico`; `GET /api/relatorios/resumo` retorna indicadores de estoque, vendas, devoluções e contas.

## Validação, persistência e erros

Nomes e unidades são obrigatórios; textos têm limite de tamanho; IDs devem ser inteiros positivos; estoque não pode ser negativo; quantidades, preço, prazo e forma de pagamento são validados; relações devem apontar para cadastros existentes. Consultas SQL usam parâmetros.

Respostas de sucesso usam `{ "data": ... }`. Erros usam `{ "error": { "code": ..., "message": ... } }`:

- `200`: consulta, atualização ou exclusão;
- `201`: cadastro;
- `400`: JSON ou campo inválido;
- `404`: rota, cadastro ou relação inexistente;
- `409`: exclusão que viola relacionamento;
- `500`: falha inesperada.

O arquivo SQLite fica em `api/data/inflowmarket.db` e não é versionado; o esquema é criado na inicialização.
