const VERSAO_BANCO = 2;
export async function inicializarBanco(banco) {
    await banco.execAsync('PRAGMA journal_mode = WAL;');
    const resultado = await banco.getFirstAsync('PRAGMA user_version;');
    if ((resultado?.user_version ?? 0) >= VERSAO_BANCO)
        return;
    await banco.execAsync(`
    DROP TABLE IF EXISTS produtos_cache;
    CREATE TABLE produtos_cache (
      id TEXT NOT NULL,
      nome TEXT NOT NULL,
      descricao TEXT,
      unidade TEXT NOT NULL,
      quantidade_estoque REAL NOT NULL DEFAULT 0,
      ativo INTEGER NOT NULL DEFAULT 1,
      atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id)
    );
    CREATE INDEX IF NOT EXISTS idx_produtos_cache_nome
      ON produtos_cache (nome COLLATE NOCASE);
  `);
    await banco.execAsync(`PRAGMA user_version = ${VERSAO_BANCO};`);
}
