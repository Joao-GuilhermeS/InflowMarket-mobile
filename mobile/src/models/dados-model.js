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

export async function listarClientesSalvos(banco) {
  return banco.getAllAsync('SELECT * FROM clientes_cache ORDER BY nome COLLATE NOCASE');
}

export async function substituirClientesSalvos(banco, clientes) {
  await banco.withTransactionAsync(async () => {
    await banco.runAsync('DELETE FROM clientes_cache');
    for (const cliente of clientes) {
      await banco.runAsync(
        'INSERT INTO clientes_cache (id, nome, telefone, email) VALUES (?, ?, ?, ?)',
        [String(cliente.id), cliente.nome, cliente.telefone, cliente.email],
      );
    }
  });
}

export async function salvarClienteLocal(banco, cliente) {
  await banco.runAsync(
    'INSERT OR REPLACE INTO clientes_cache (id, nome, telefone, email) VALUES (?, ?, ?, ?)',
    [String(cliente.id), cliente.nome, cliente.telefone, cliente.email],
  );
}

export async function excluirClienteLocal(banco, id) {
  await banco.runAsync('DELETE FROM clientes_cache WHERE id = ?', String(id));
}

export async function listarUsuariosSalvos(banco) {
  const usuarios = await banco.getAllAsync('SELECT * FROM usuarios_cache ORDER BY nome COLLATE NOCASE');
  return usuarios.map((usuario) => ({ ...usuario, ativo: usuario.ativo === 1 }));
}

export async function substituirUsuariosSalvos(banco, usuarios) {
  await banco.withTransactionAsync(async () => {
    await banco.runAsync('DELETE FROM usuarios_cache');
    for (const usuario of usuarios) {
      await banco.runAsync(
        'INSERT INTO usuarios_cache (id, nome, email, perfil, ativo) VALUES (?, ?, ?, ?, ?)',
        [String(usuario.id), usuario.nome, usuario.email, usuario.perfil, usuario.ativo ? 1 : 0],
      );
    }
  });
}

export async function salvarUsuarioLocal(banco, usuario) {
  await banco.runAsync(
    'INSERT OR REPLACE INTO usuarios_cache (id, nome, email, perfil, ativo) VALUES (?, ?, ?, ?, ?)',
    [String(usuario.id), usuario.nome, usuario.email, usuario.perfil, usuario.ativo ? 1 : 0],
  );
}

export async function excluirUsuarioLocal(banco, id) {
  await banco.runAsync('DELETE FROM usuarios_cache WHERE id = ?', String(id));
}

export async function listarVendasSalvas(banco) {
  const vendas = await banco.getAllAsync('SELECT * FROM vendas_cache ORDER BY data DESC, id DESC');
  const itens = await banco.getAllAsync('SELECT * FROM itens_venda_cache ORDER BY id');
  const itensPorVenda = new Map();
  for (const item of itens) {
    const lista = itensPorVenda.get(item.venda_id) ?? [];
    lista.push(item);
    itensPorVenda.set(item.venda_id, lista);
  }
  return vendas.map((venda) => ({ ...venda, itens: itensPorVenda.get(venda.id) ?? [] }));
}

export async function obterVendaSalva(banco, id) {
  const venda = await banco.getFirstAsync('SELECT * FROM vendas_cache WHERE id = ?', String(id));
  if (!venda) return null;
  const itens = await banco.getAllAsync(
    'SELECT * FROM itens_venda_cache WHERE venda_id = ? ORDER BY id', String(id),
  );
  return { ...venda, itens };
}

export async function salvarVendaLocal(banco, venda) {
  await banco.withTransactionAsync(async () => {
    await banco.runAsync(`
      INSERT OR REPLACE INTO vendas_cache
        (id, cliente_id, cliente, data, vence_em, total, forma_pagamento, prazo_dias, valor_pago, saldo, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [String(venda.id), venda.cliente_id == null ? null : String(venda.cliente_id), venda.cliente ?? null,
      venda.data, venda.vence_em ?? null, Number(venda.total), venda.forma_pagamento, Number(venda.prazo_dias ?? 0),
      Number(venda.valor_pago ?? 0), Number(venda.saldo ?? venda.total), venda.status ?? 'ABERTA']);

    if (Array.isArray(venda.itens)) {
      await banco.runAsync('DELETE FROM itens_venda_cache WHERE venda_id = ?', String(venda.id));
      for (const item of venda.itens) {
        await banco.runAsync(`
          INSERT OR REPLACE INTO itens_venda_cache
            (id, venda_id, produto_id, produto, unidade, quantidade, preco_unitario, total)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [String(item.id), String(venda.id), String(item.produto_id), item.produto,
          item.unidade ?? null, Number(item.quantidade), Number(item.preco_unitario), Number(item.total)]);
      }
    }
  });
}

export async function substituirVendasSalvas(banco, vendas) {
  await banco.withTransactionAsync(async () => {
    for (const venda of vendas) {
      await banco.runAsync(`
        INSERT OR REPLACE INTO vendas_cache
          (id, cliente_id, cliente, data, vence_em, total, forma_pagamento, prazo_dias, valor_pago, saldo, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [String(venda.id), venda.cliente_id == null ? null : String(venda.cliente_id), venda.cliente ?? null,
        venda.data, venda.vence_em ?? null, Number(venda.total), venda.forma_pagamento, Number(venda.prazo_dias ?? 0),
        Number(venda.valor_pago ?? 0), Number(venda.saldo ?? venda.total), venda.status ?? 'ABERTA']);
    }
  });
}

export async function listarPagamentosSalvos(banco) {
  const pagamentos = await banco.getAllAsync('SELECT * FROM pagamentos_cache ORDER BY data DESC, id DESC');
  const aplicacoes = await banco.getAllAsync('SELECT * FROM aplicacoes_pagamento_cache ORDER BY id');
  const aplicacoesPorPagamento = new Map();
  for (const aplicacao of aplicacoes) {
    const lista = aplicacoesPorPagamento.get(aplicacao.pagamento_id) ?? [];
    lista.push({ venda_id: aplicacao.venda_id, valor: aplicacao.valor });
    aplicacoesPorPagamento.set(aplicacao.pagamento_id, lista);
  }
  return pagamentos.map((pagamento) => ({
    ...pagamento,
    aplicacoes: aplicacoesPorPagamento.get(pagamento.id) ?? [],
  }));
}

export async function salvarPagamentoLocal(banco, pagamento) {
  await banco.withTransactionAsync(async () => {
    await banco.runAsync(`
      INSERT OR REPLACE INTO pagamentos_cache (id, cliente_id, cliente, valor, forma, data, observacao)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [String(pagamento.id), pagamento.cliente_id == null ? null : String(pagamento.cliente_id),
      pagamento.cliente ?? null, Number(pagamento.valor), pagamento.forma, pagamento.data ?? new Date().toISOString(),
      pagamento.observacao ?? null]);
    if (Array.isArray(pagamento.aplicacoes)) {
      await banco.runAsync('DELETE FROM aplicacoes_pagamento_cache WHERE pagamento_id = ?', String(pagamento.id));
      for (const aplicacao of pagamento.aplicacoes) {
        await banco.runAsync(`
          INSERT INTO aplicacoes_pagamento_cache (id, pagamento_id, venda_id, valor)
          VALUES (?, ?, ?, ?)
        `, [`${pagamento.id}-${aplicacao.venda_id}`, String(pagamento.id), String(aplicacao.venda_id), Number(aplicacao.valor)]);
      }
    }
  });
}

export async function listarContasReceberSalvas(banco) {
  return banco.getAllAsync('SELECT * FROM contas_receber_cache ORDER BY vence_em, venda_id');
}

export async function substituirContasReceberSalvas(banco, contas) {
  await banco.withTransactionAsync(async () => {
    await banco.runAsync('DELETE FROM contas_receber_cache');
    for (const conta of contas) {
      await banco.runAsync(`
        INSERT INTO contas_receber_cache
          (venda_id, cliente_id, cliente, data, vence_em, total, valor_pago, saldo, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [String(conta.venda_id), String(conta.cliente_id), conta.cliente, conta.data, conta.vence_em ?? null,
        Number(conta.total), Number(conta.valor_pago), Number(conta.saldo), conta.status]);
    }
  });
}

export async function listarCobrancasSalvas(banco) {
  return banco.getAllAsync('SELECT * FROM cobrancas_cache ORDER BY data DESC, id DESC');
}

export async function substituirCobrancasSalvas(banco, cobrancas) {
  await banco.withTransactionAsync(async () => {
    for (const cobranca of cobrancas) {
      await banco.runAsync(`
        INSERT OR REPLACE INTO cobrancas_cache
          (id, cliente_id, cliente, venda_id, responsavel, observacao, data)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [String(cobranca.id), String(cobranca.cliente_id), cobranca.cliente,
        cobranca.venda_id == null ? null : String(cobranca.venda_id), cobranca.responsavel, cobranca.observacao, cobranca.data]);
    }
  });
}

export async function salvarCobrancaLocal(banco, cobranca) {
  await banco.runAsync(`
    INSERT OR REPLACE INTO cobrancas_cache
      (id, cliente_id, cliente, venda_id, responsavel, observacao, data)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [String(cobranca.id), String(cobranca.cliente_id), cobranca.cliente ?? '',
    cobranca.venda_id == null ? null : String(cobranca.venda_id), cobranca.responsavel,
    cobranca.observacao, cobranca.data ?? new Date().toISOString()]);
}

export async function listarDevolucoesSalvas(banco) {
  return banco.getAllAsync('SELECT * FROM devolucoes_cache ORDER BY data DESC, id DESC');
}

export async function substituirDevolucoesSalvas(banco, devolucoes) {
  await banco.withTransactionAsync(async () => {
    for (const devolucao of devolucoes) {
      await banco.runAsync(`
        INSERT OR REPLACE INTO devolucoes_cache
          (id, venda_id, cliente, motivo, responsavel, valor, data, item_venda_id, produto_id, produto, quantidade, valor_item)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [String(devolucao.id), String(devolucao.venda_id), devolucao.cliente ?? null, devolucao.motivo,
        devolucao.responsavel, Number(devolucao.valor), devolucao.data, String(devolucao.item_venda_id),
        String(devolucao.produto_id), devolucao.produto, Number(devolucao.quantidade), Number(devolucao.valor_item)]);
    }
  });
}

export async function salvarDevolucaoLocal(banco, devolucao) {
  await banco.runAsync(`
    INSERT OR REPLACE INTO devolucoes_cache
      (id, venda_id, cliente, motivo, responsavel, valor, data, item_venda_id, produto_id, produto, quantidade, valor_item)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [String(devolucao.id), String(devolucao.venda_id), devolucao.cliente ?? null, devolucao.motivo,
    devolucao.responsavel, Number(devolucao.valor), devolucao.data ?? new Date().toISOString(),
    String(devolucao.item_venda_id), String(devolucao.produto_id), devolucao.produto,
    Number(devolucao.quantidade), Number(devolucao.valor_item ?? devolucao.valor)]);
}

export async function listarAjustesEstoqueSalvos(banco) {
  return banco.getAllAsync('SELECT * FROM ajustes_estoque_cache ORDER BY data DESC, id DESC');
}

export async function substituirAjustesEstoqueSalvos(banco, ajustes) {
  await banco.withTransactionAsync(async () => {
    for (const ajuste of ajustes) {
      await banco.runAsync(`
        INSERT OR REPLACE INTO ajustes_estoque_cache
          (id, produto_id, produto, variacao, motivo, responsavel, data)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [String(ajuste.id), String(ajuste.produto_id), ajuste.produto, Number(ajuste.variacao),
        ajuste.motivo, ajuste.responsavel, ajuste.data]);
    }
  });
}

export async function salvarAjusteEstoqueLocal(banco, ajuste) {
  await banco.runAsync(`
    INSERT OR REPLACE INTO ajustes_estoque_cache
      (id, produto_id, produto, variacao, motivo, responsavel, data)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [String(ajuste.id), String(ajuste.produto_id), ajuste.produto, Number(ajuste.variacao),
    ajuste.motivo, ajuste.responsavel, ajuste.data ?? new Date().toISOString()]);
}

export async function listarHistoricoSalvo(banco) {
  return banco.getAllAsync('SELECT * FROM historico_cache ORDER BY data DESC, id DESC');
}

export async function substituirHistoricoSalvo(banco, registros) {
  await banco.withTransactionAsync(async () => {
    for (const registro of registros) {
      await banco.runAsync(`
        INSERT OR REPLACE INTO historico_cache
          (id, entidade, entidade_id, acao, descricao, responsavel, data)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [String(registro.id), registro.entidade, String(registro.entidade_id), registro.acao,
        registro.descricao, registro.responsavel, registro.data]);
    }
  });
}
