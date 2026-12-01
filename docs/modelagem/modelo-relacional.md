# Modelo relacional simplificado

A versão acadêmica usa SQLite local no servidor e no aplicativo. As entidades principais são produto, fornecedor, entrada de mercadoria e item de entrada.

```sql
CREATE TABLE fornecedores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  telefone TEXT,
  email TEXT
);

CREATE TABLE produtos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  descricao TEXT,
  unidade TEXT NOT NULL DEFAULT 'un',
  quantidade_estoque REAL NOT NULL DEFAULT 0,
  ativo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE entradas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fornecedor_id INTEGER NOT NULL REFERENCES fornecedores(id),
  criada_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE itens_entrada (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entrada_id INTEGER NOT NULL REFERENCES entradas(id),
  produto_id INTEGER NOT NULL REFERENCES produtos(id),
  quantidade REAL NOT NULL CHECK (quantidade > 0)
);
```

Uma entrada aponta para um fornecedor e possui itens associados a produtos. Ao registrar a entrada pela API, o estoque do produto é atualizado em uma transação SQLite. No dispositivo, a tabela `produtos_cache` armazena os produtos sincronizados para leitura offline.
