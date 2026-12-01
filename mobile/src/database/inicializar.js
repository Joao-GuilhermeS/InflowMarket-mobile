const VERSAO_BANCO = 4;

export async function inicializarBanco(banco) {
  const versaoAtual = await banco.getFirstAsync('PRAGMA user_version;');
  if ((versaoAtual?.user_version ?? 0) >= VERSAO_BANCO) return;

  await banco.withTransactionAsync(async () => {
    await banco.execAsync(`
      DROP TABLE IF EXISTS produtos_cache;
      DROP TABLE IF EXISTS fornecedores_cache;
      DROP TABLE IF EXISTS entradas_cache;

      CREATE TABLE produtos_cache (
        id TEXT PRIMARY KEY NOT NULL,
        nome TEXT NOT NULL,
        descricao TEXT,
        unidade TEXT NOT NULL,
        quantidade_estoque REAL NOT NULL DEFAULT 0,
        ativo INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE fornecedores_cache (
        id TEXT PRIMARY KEY NOT NULL,
        nome TEXT NOT NULL,
        telefone TEXT,
        email TEXT
      );

      CREATE TABLE entradas_cache (
        id TEXT PRIMARY KEY NOT NULL,
        criada_em TEXT NOT NULL,
        fornecedor_id TEXT NOT NULL,
        produto_id TEXT NOT NULL,
        fornecedor TEXT NOT NULL,
        produto TEXT NOT NULL,
        quantidade REAL NOT NULL
      );

      CREATE INDEX idx_produtos_cache_nome ON produtos_cache (nome COLLATE NOCASE);
      CREATE INDEX idx_fornecedores_cache_nome ON fornecedores_cache (nome COLLATE NOCASE);
    `);
    await banco.execAsync(`PRAGMA user_version = ${VERSAO_BANCO};`);
  });
}
