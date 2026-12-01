const VERSAO_BANCO = 7;

export async function inicializarBanco(banco) {
  const versaoAtual = await banco.getFirstAsync('PRAGMA user_version;');
  if ((versaoAtual?.user_version ?? 0) >= VERSAO_BANCO) return;

  await banco.withTransactionAsync(async () => {
    await banco.execAsync(`
      CREATE TABLE IF NOT EXISTS produtos_cache (
        id TEXT PRIMARY KEY NOT NULL,
        nome TEXT NOT NULL,
        descricao TEXT,
        unidade TEXT NOT NULL,
        quantidade_estoque REAL NOT NULL DEFAULT 0,
        ativo INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS fornecedores_cache (
        id TEXT PRIMARY KEY NOT NULL,
        nome TEXT NOT NULL,
        telefone TEXT,
        email TEXT
      );

      CREATE TABLE IF NOT EXISTS entradas_cache (
        id TEXT PRIMARY KEY NOT NULL,
        criada_em TEXT NOT NULL,
        fornecedor_id TEXT NOT NULL,
        produto_id TEXT NOT NULL,
        fornecedor TEXT NOT NULL,
        produto TEXT NOT NULL,
        quantidade REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS clientes_cache (
        id TEXT PRIMARY KEY NOT NULL,
        nome TEXT NOT NULL,
        telefone TEXT,
        email TEXT
      );

      CREATE TABLE IF NOT EXISTS usuarios_cache (
        id TEXT PRIMARY KEY NOT NULL,
        nome TEXT NOT NULL,
        email TEXT,
        perfil TEXT NOT NULL,
        ativo INTEGER NOT NULL DEFAULT 1
      );

      CREATE INDEX IF NOT EXISTS idx_produtos_cache_nome ON produtos_cache (nome COLLATE NOCASE);
      CREATE INDEX IF NOT EXISTS idx_fornecedores_cache_nome ON fornecedores_cache (nome COLLATE NOCASE);

      CREATE TABLE IF NOT EXISTS vendas_cache (
        id TEXT PRIMARY KEY NOT NULL,
        cliente_id TEXT,
        cliente TEXT,
        data TEXT NOT NULL,
        vence_em TEXT,
        total REAL NOT NULL,
        forma_pagamento TEXT NOT NULL,
        prazo_dias INTEGER NOT NULL DEFAULT 0,
        valor_pago REAL NOT NULL DEFAULT 0,
        saldo REAL NOT NULL DEFAULT 0,
        status TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS itens_venda_cache (
        id TEXT PRIMARY KEY NOT NULL,
        venda_id TEXT NOT NULL,
        produto_id TEXT NOT NULL,
        produto TEXT NOT NULL,
        unidade TEXT,
        quantidade REAL NOT NULL,
        preco_unitario REAL NOT NULL,
        total REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS pagamentos_cache (
        id TEXT PRIMARY KEY NOT NULL,
        cliente_id TEXT,
        cliente TEXT,
        valor REAL NOT NULL,
        forma TEXT NOT NULL,
        data TEXT NOT NULL,
        observacao TEXT
      );

      CREATE TABLE IF NOT EXISTS aplicacoes_pagamento_cache (
        id TEXT PRIMARY KEY NOT NULL,
        pagamento_id TEXT NOT NULL,
        venda_id TEXT NOT NULL,
        valor REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS contas_receber_cache (
        venda_id TEXT PRIMARY KEY NOT NULL,
        cliente_id TEXT NOT NULL,
        cliente TEXT NOT NULL,
        data TEXT NOT NULL,
        vence_em TEXT,
        total REAL NOT NULL,
        valor_pago REAL NOT NULL,
        saldo REAL NOT NULL,
        status TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS cobrancas_cache (
        id TEXT PRIMARY KEY NOT NULL,
        cliente_id TEXT NOT NULL,
        cliente TEXT NOT NULL,
        venda_id TEXT,
        responsavel TEXT NOT NULL,
        observacao TEXT NOT NULL,
        data TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS devolucoes_cache (
        id TEXT PRIMARY KEY NOT NULL,
        venda_id TEXT NOT NULL,
        cliente TEXT,
        motivo TEXT NOT NULL,
        responsavel TEXT NOT NULL,
        valor REAL NOT NULL,
        data TEXT NOT NULL,
        item_venda_id TEXT NOT NULL,
        produto_id TEXT NOT NULL,
        produto TEXT NOT NULL,
        quantidade REAL NOT NULL,
        valor_item REAL NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ajustes_estoque_cache (
        id TEXT PRIMARY KEY NOT NULL,
        produto_id TEXT NOT NULL,
        produto TEXT NOT NULL,
        variacao REAL NOT NULL,
        motivo TEXT NOT NULL,
        responsavel TEXT NOT NULL,
        data TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS historico_cache (
        id TEXT PRIMARY KEY NOT NULL,
        entidade TEXT NOT NULL,
        entidade_id TEXT NOT NULL,
        acao TEXT NOT NULL,
        descricao TEXT NOT NULL,
        responsavel TEXT NOT NULL,
        data TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_vendas_cache_data ON vendas_cache (data DESC, id DESC);
      CREATE INDEX IF NOT EXISTS idx_itens_venda_cache_venda ON itens_venda_cache (venda_id);
      CREATE INDEX IF NOT EXISTS idx_contas_receber_cache_vencimento ON contas_receber_cache (vence_em, venda_id);
      CREATE INDEX IF NOT EXISTS idx_historico_cache_data ON historico_cache (data DESC, id DESC);
    `);
    await banco.execAsync(`PRAGMA user_version = ${VERSAO_BANCO};`);
  });
}
