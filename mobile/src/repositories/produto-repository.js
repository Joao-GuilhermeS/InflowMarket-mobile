function converter(linha) {
    return { ...linha, ativo: linha.ativo === 1 };
}
async function inserirNoBanco(banco, produto) {
    await banco.runAsync(`INSERT INTO produtos_cache
      (id, nome, descricao, unidade, quantidade_estoque, ativo, atualizado_em)
     VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`, [produto.id, produto.nome, produto.descricao, produto.unidade,
        produto.quantidade_estoque ?? 0, produto.ativo ? 1 : 0]);
}
export async function listarProdutosSalvos(banco) {
    const linhas = await banco.getAllAsync(`SELECT id, nome, descricao, unidade, quantidade_estoque, ativo
       FROM produtos_cache
      ORDER BY nome COLLATE NOCASE`);
    return linhas.map(converter);
}
export async function substituirProdutosSalvos(banco, produtos) {
    await banco.withTransactionAsync(async () => {
        await banco.runAsync('DELETE FROM produtos_cache');
        for (const produto of produtos)
            await inserirNoBanco(banco, produto);
    });
}
export async function atualizarProdutoSalvo(banco, produto) {
    const resultado = await banco.runAsync(`UPDATE produtos_cache
        SET nome = ?, descricao = ?, unidade = ?, quantidade_estoque = ?, ativo = ?, atualizado_em = CURRENT_TIMESTAMP
      WHERE id = ?`, [produto.nome, produto.descricao, produto.unidade, produto.quantidade_estoque ?? 0,
        produto.ativo ? 1 : 0, produto.id]);
    if (resultado.changes === 0)
        await inserirNoBanco(banco, produto);
}
export async function excluirProdutoSalvo(banco, produtoId) {
    await banco.runAsync('DELETE FROM produtos_cache WHERE id = ?', produtoId);
}
