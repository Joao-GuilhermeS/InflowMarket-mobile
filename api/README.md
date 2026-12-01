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

Uma entrada pertence a um fornecedor e relaciona um produto por meio de `itens_entrada`. Criar, editar ou excluir uma entrada altera o estoque na mesma transação SQLite.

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

## Validação, persistência e erros

Nomes e unidades são obrigatórios; textos têm limite de tamanho; IDs devem ser inteiros positivos; estoque não pode ser negativo; quantidade de entrada precisa ser maior que zero; fornecedor e produto devem existir. Consultas SQL usam parâmetros.

Respostas de sucesso usam `{ "data": ... }`. Erros usam `{ "error": { "code": ..., "message": ... } }`:

- `200`: consulta, atualização ou exclusão;
- `201`: cadastro;
- `400`: JSON ou campo inválido;
- `404`: rota, cadastro ou relação inexistente;
- `409`: exclusão que viola relacionamento;
- `500`: falha inesperada.

O arquivo SQLite fica em `api/data/inflowmarket.db` e não é versionado; o esquema é criado na inicialização.
