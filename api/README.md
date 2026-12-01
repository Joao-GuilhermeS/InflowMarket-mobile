# API InflowMarket

API REST para o aplicativo React Native. O servidor usa Node.js, Express e SQLite local; não precisa de conta ou serviço externo.

## Requisitos

- Node.js 22.13 ou superior
- npm

## Executar

```bash
npm install
npm run dev
```

A API inicia em `http://localhost:3000`. O banco é criado automaticamente em `api/data/inflowmarket.db` e continua salvo entre reinicializações.

## Rotas

| Método | Caminho | Uso |
| --- | --- | --- |
| GET | `/api/health` | Verificar servidor |
| GET, POST | `/api/produtos` | Listar e cadastrar produtos |
| GET, PUT, DELETE | `/api/produtos/:id` | Consultar, atualizar e remover produto |
| GET, POST | `/api/fornecedores` | Listar e cadastrar fornecedores |
| GET, PUT, DELETE | `/api/fornecedores/:id` | Consultar, atualizar e remover fornecedor |
| GET, POST | `/api/entradas` | Consultar entradas e registrar reposição |

As respostas usam JSON no formato `{ "data": ... }`. Erros usam `{ "error": { "code": ..., "message": ... } }` e status HTTP adequados. Os campos são validados e as consultas ao SQLite usam parâmetros.

Exemplo de produto:

```json
{ "nome": "Tomate", "descricao": "Tomate italiano", "unidade": "kg", "quantidade_estoque": 12 }
```

Exemplo de entrada (depois de criar fornecedor e produto):

```json
{ "fornecedor_id": 1, "produto_id": 1, "quantidade": 8 }
```
