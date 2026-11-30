# API do InflowMarket Mobile

API acadêmica em Node.js e Express. O banco continua sendo o PostgreSQL do Supabase já utilizado pelo InflowMarket.

## Configuração

Requisitos: Node.js 22 ou superior e acesso ao projeto Supabase.

```powershell
cd api
npm ci
Copy-Item .env.example .env
npm run dev
```

Preencha `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` no `.env`. Não use uma chave `service_role` ou `secret` no aplicativo mobile.

## Recursos

Todas as respostas usam JSON. As rotas de dados exigem `Authorization: Bearer <token>` de uma sessão autenticada do Supabase.

| Método e rota | Uso |
|---|---|
| `GET /api/health` | Verifica se a API está ativa. |
| `GET /api/produtos` | Lista produtos acessíveis pelo usuário. |
| `GET /api/produtos/:id` | Consulta um produto. |
| `POST /api/produtos` | Cadastra um produto. |
| `PUT /api/produtos/:id` | Atualiza um produto. |
| `PATCH /api/produtos/:id` | Atualiza somente os campos enviados de um produto. |
| `DELETE /api/produtos/:id` | Remove um produto. |
| `GET /api/fornecedores` | Lista fornecedores. |
| `GET /api/fornecedores/:id` | Consulta um fornecedor. |
| `POST /api/fornecedores` | Cadastra um fornecedor. |
| `PUT /api/fornecedores/:id` | Atualiza um fornecedor. |
| `PATCH /api/fornecedores/:id` | Atualiza somente os campos enviados de um fornecedor. |
| `DELETE /api/fornecedores/:id` | Remove um fornecedor. |
| `GET /api/entradas` | Lista entradas de mercadorias. |
| `GET /api/entradas/:id` | Consulta entrada, fornecedor e itens/produtos. |
| `POST /api/entradas` | Abre uma entrada para um fornecedor. |
| `POST /api/entradas/:id/itens` | Adiciona produto, quantidade e custo à entrada aberta. |
| `PUT /api/entradas/:id` | Atualiza fornecedor e observação de uma entrada aberta. |
| `DELETE /api/entradas/:id` | Remove uma entrada ainda aberta. |
| `POST /api/entradas/:id/finalizar` | Finaliza a entrada e atualiza o estoque pela função já existente. |

Operações de cadastro e alteração exigem o perfil adequado e continuam sujeitas às políticas RLS do Supabase. Entradas só podem ser editadas ou removidas enquanto estiverem abertas.

Os endpoints de atualização usam `PUT` com os campos obrigatórios do cadastro ou `PATCH` com um ou mais campos permitidos. Campos desconhecidos e atualizações vazias são rejeitados. Respostas de erro seguem o formato `{ "error": { "code": "...", "message": "..." } }`; respostas de sucesso seguem `{ "data": ... }`.

## Exemplo de dados

```json
{
  "nome": "Tomate italiano",
  "descricao": "Caixa para venda na feira",
  "unidade": "kg"
}
```

Uma entrada começa com `fornecedor_id` e, opcionalmente, `observacao`. Depois, cada item é adicionado com `produto_id`, `quantidade` e `custo_unitario`; por fim, a rota de finalização registra a movimentação de estoque.
