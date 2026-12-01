function converterProduto(linha) {
  return { ...linha, ativo: linha.ativo === 1 };
}

export async function listarProdutosSalvos(banco) {
  const linhas = await banco.getAllAsync(
    'SELECT * FROM produtos_cache ORDER BY nome COLLATE NOCASE',
  );
  return linhas.map(converterProduto);
}

export async function substituirProdutosSalvos(banco, produtos) {
  await banco.withTransactionAsync(async () => {
    await banco.runAsync('DELETE FROM produtos_cache');
    for (const produto of produtos) {
      await banco.runAsync(
        `INSERT INTO produtos_cache (id, nome, descricao, unidade, quantidade_estoque, ativo)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [String(produto.id), produto.nome, produto.descricao, produto.unidade,
          produto.quantidade_estoque ?? 0, produto.ativo ? 1 : 0],
      );
    }
  });
}

export async function salvarProdutoLocal(banco, produto) {
  await banco.runAsync(
    `INSERT OR REPLACE INTO produtos_cache
      (id, nome, descricao, unidade, quantidade_estoque, ativo)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [String(produto.id), produto.nome, produto.descricao, produto.unidade,
      produto.quantidade_estoque ?? 0, produto.ativo ? 1 : 0],
  );
}

export async function excluirProdutoLocal(banco, id) {
  await banco.runAsync('DELETE FROM produtos_cache WHERE id = ?', String(id));
}

export async function listarFornecedoresSalvos(banco) {
  return banco.getAllAsync('SELECT * FROM fornecedores_cache ORDER BY nome COLLATE NOCASE');
}

export async function substituirFornecedoresSalvos(banco, fornecedores) {
  await banco.withTransactionAsync(async () => {
    await banco.runAsync('DELETE FROM fornecedores_cache');
    for (const fornecedor of fornecedores) {
      await banco.runAsync(
        'INSERT INTO fornecedores_cache (id, nome, telefone, email) VALUES (?, ?, ?, ?)',
        [String(fornecedor.id), fornecedor.nome, fornecedor.telefone, fornecedor.email],
      );
    }
  });
}

export async function salvarFornecedorLocal(banco, fornecedor) {
  await banco.runAsync(
    `INSERT OR REPLACE INTO fornecedores_cache (id, nome, telefone, email)
     VALUES (?, ?, ?, ?)`,
    [String(fornecedor.id), fornecedor.nome, fornecedor.telefone, fornecedor.email],
  );
}

export async function excluirFornecedorLocal(banco, id) {
  await banco.runAsync('DELETE FROM fornecedores_cache WHERE id = ?', String(id));
}

export async function listarEntradasSalvas(banco) {
  return banco.getAllAsync('SELECT * FROM entradas_cache ORDER BY criada_em DESC, id DESC');
}

export async function substituirEntradasSalvas(banco, entradas) {
  await banco.withTransactionAsync(async () => {
    await banco.runAsync('DELETE FROM entradas_cache');
    for (const entrada of entradas) {
      await banco.runAsync(
        `INSERT INTO entradas_cache
          (id, criada_em, fornecedor_id, produto_id, fornecedor, produto, quantidade)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [String(entrada.id), entrada.criada_em, String(entrada.fornecedor_id), String(entrada.produto_id),
          entrada.fornecedor, entrada.produto, entrada.quantidade],
      );
    }
  });
}

export async function salvarEntradaLocal(banco, entrada) {
  await banco.runAsync(
    `INSERT OR REPLACE INTO entradas_cache
      (id, criada_em, fornecedor_id, produto_id, fornecedor, produto, quantidade)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [String(entrada.id), entrada.criada_em, String(entrada.fornecedor_id), String(entrada.produto_id),
      entrada.fornecedor, entrada.produto, entrada.quantidade],
  );
}

export async function excluirEntradaLocal(banco, id) {
  await banco.runAsync('DELETE FROM entradas_cache WHERE id = ?', String(id));
}
