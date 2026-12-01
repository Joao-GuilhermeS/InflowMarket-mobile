import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = dirname(fileURLToPath(import.meta.url));
const arquivo = join(pasta, '../../data/inflowmarket.db');
mkdirSync(dirname(arquivo), { recursive: true });

export const banco = new DatabaseSync(arquivo);
banco.exec('PRAGMA foreign_keys = ON;');
banco.exec(`
  CREATE TABLE IF NOT EXISTS fornecedores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    telefone TEXT,
    email TEXT,
    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS produtos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    descricao TEXT,
    unidade TEXT NOT NULL DEFAULT 'un',
    quantidade_estoque REAL NOT NULL DEFAULT 0,
    ativo INTEGER NOT NULL DEFAULT 1,
    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS entradas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fornecedor_id INTEGER NOT NULL REFERENCES fornecedores(id),
    criada_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS itens_entrada (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entrada_id INTEGER NOT NULL REFERENCES entradas(id) ON DELETE CASCADE,
    produto_id INTEGER NOT NULL REFERENCES produtos(id),
    quantidade REAL NOT NULL CHECK (quantidade > 0)
  );
  CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    telefone TEXT,
    email TEXT,
    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT,
    perfil TEXT NOT NULL DEFAULT 'VENDEDOR' CHECK (perfil IN ('GERENTE', 'VENDEDOR')),
    ativo INTEGER NOT NULL DEFAULT 1,
    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS vendas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER REFERENCES clientes(id) ON DELETE SET NULL,
    data TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    vence_em TEXT,
    total REAL NOT NULL DEFAULT 0,
    forma_pagamento TEXT NOT NULL,
    prazo_dias INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS itens_venda (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venda_id INTEGER NOT NULL REFERENCES vendas(id) ON DELETE CASCADE,
    produto_id INTEGER NOT NULL REFERENCES produtos(id),
    quantidade REAL NOT NULL CHECK (quantidade > 0),
    preco_unitario REAL NOT NULL CHECK (preco_unitario >= 0),
    total REAL NOT NULL CHECK (total >= 0)
  );
  CREATE TABLE IF NOT EXISTS pagamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER REFERENCES clientes(id) ON DELETE SET NULL,
    valor REAL NOT NULL CHECK (valor > 0),
    forma TEXT NOT NULL,
    data TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observacao TEXT
  );
  CREATE TABLE IF NOT EXISTS pagamento_aplicacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pagamento_id INTEGER NOT NULL REFERENCES pagamentos(id) ON DELETE CASCADE,
    venda_id INTEGER NOT NULL REFERENCES vendas(id),
    valor REAL NOT NULL CHECK (valor > 0)
  );
  CREATE TABLE IF NOT EXISTS cobrancas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    venda_id INTEGER REFERENCES vendas(id),
    responsavel TEXT NOT NULL,
    observacao TEXT NOT NULL,
    data TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS devolucoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venda_id INTEGER NOT NULL REFERENCES vendas(id),
    motivo TEXT NOT NULL,
    responsavel TEXT NOT NULL,
    valor REAL NOT NULL CHECK (valor > 0),
    data TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS itens_devolucao (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    devolucao_id INTEGER NOT NULL REFERENCES devolucoes(id) ON DELETE CASCADE,
    item_venda_id INTEGER NOT NULL REFERENCES itens_venda(id),
    produto_id INTEGER NOT NULL REFERENCES produtos(id),
    quantidade REAL NOT NULL CHECK (quantidade > 0),
    valor REAL NOT NULL CHECK (valor > 0)
  );
  CREATE TABLE IF NOT EXISTS ajustes_estoque (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    produto_id INTEGER NOT NULL REFERENCES produtos(id),
    variacao REAL NOT NULL CHECK (variacao != 0),
    motivo TEXT NOT NULL,
    responsavel TEXT NOT NULL,
    data TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS historico (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entidade TEXT NOT NULL,
    entidade_id INTEGER NOT NULL,
    acao TEXT NOT NULL,
    descricao TEXT NOT NULL,
    responsavel TEXT NOT NULL DEFAULT 'Aplicativo',
    data TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_vendas_data ON vendas (data DESC);
  CREATE INDEX IF NOT EXISTS idx_vendas_cliente ON vendas (cliente_id, data, id);
  CREATE INDEX IF NOT EXISTS idx_aplicacoes_venda ON pagamento_aplicacoes (venda_id);
  CREATE INDEX IF NOT EXISTS idx_cobrancas_cliente_data ON cobrancas (cliente_id, data DESC);
  CREATE INDEX IF NOT EXISTS idx_devolucoes_venda ON devolucoes (venda_id, data DESC);
  CREATE INDEX IF NOT EXISTS idx_historico_data ON historico (data DESC, id DESC);
`);
