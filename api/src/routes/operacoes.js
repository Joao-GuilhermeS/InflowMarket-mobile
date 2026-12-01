import { Router } from 'express';
import { banco } from '../database/database.js';
import { registrarHistorico } from '../lib/historico.js';
import { executarTransacao } from '../lib/transacao.js';
import { ApiError, validarId, validarTexto } from '../lib/validacao.js';

export const cobrancasRouter = Router();
export const devolucoesRouter = Router();
export const estoqueRouter = Router();
export const historicoRouter = Router();
export const relatoriosRouter = Router();

cobrancasRouter.get('/', (req, res) => {
  const cobrancas = banco.prepare(`
    SELECT cobrancas.id, cobrancas.cliente_id, clientes.nome AS cliente,
      cobrancas.venda_id, cobrancas.responsavel, cobrancas.observacao, cobrancas.data
    FROM cobrancas JOIN clientes ON clientes.id = cobrancas.cliente_id
    ORDER BY cobrancas.data DESC, cobrancas.id DESC
  `).all();
  res.status(200).json({ data: cobrancas });
});

cobrancasRouter.post('/', (req, res) => {
  const clienteId = validarId(req.body?.cliente_id, 'cliente_id');
  const vendaId = req.body?.venda_id === undefined || req.body?.venda_id === null || req.body?.venda_id === ''
    ? null : validarId(req.body.venda_id, 'venda_id');
  const responsavel = validarTexto(req.body?.responsavel, 'responsavel', true, 120);
  const observacao = validarTexto(req.body?.observacao, 'observacao', true, 500);
  if (!banco.prepare('SELECT id FROM clientes WHERE id = ?').get(clienteId)) {
    throw new ApiError(404, 'CLIENTE_NAO_ENCONTRADO', 'Cliente não encontrado.');
  }
  if (vendaId) {
    const venda = banco.prepare(`
      SELECT vendas.cliente_id, vendas.total,
        COALESCE((SELECT SUM(valor) FROM pagamento_aplicacoes WHERE venda_id = vendas.id), 0) AS valor_pago
      FROM vendas WHERE vendas.id = ?
    `).get(vendaId);
    if (!venda || venda.cliente_id !== clienteId) throw new ApiError(404, 'VENDA_NAO_ENCONTRADA', 'A venda não pertence ao cliente informado.');
    if (venda.total <= venda.valor_pago) throw new ApiError(400, 'CONTA_PAGA', 'Não é possível cobrar uma venda sem saldo em aberto.');
  }
  const resultado = executarTransacao(() => {
    const insercao = banco.prepare(`
      INSERT INTO cobrancas (cliente_id, venda_id, responsavel, observacao)
      VALUES (?, ?, ?, ?)
    `).run(clienteId, vendaId, responsavel, observacao);
    const id = Number(insercao.lastInsertRowid);
    registrarHistorico({ entidade: 'COBRANCA', entidadeId: id, acao: 'REGISTRADA', responsavel, descricao: `Cobrança registrada para o cliente #${clienteId}.` });
    return id;
  })();
  const cobranca = banco.prepare(`
    SELECT cobrancas.id, cobrancas.cliente_id, clientes.nome AS cliente,
      cobrancas.venda_id, cobrancas.responsavel, cobrancas.observacao, cobrancas.data
    FROM cobrancas JOIN clientes ON clientes.id = cobrancas.cliente_id
    WHERE cobrancas.id = ?
  `).get(resultado);
  res.status(201).json({ data: cobranca });
});

devolucoesRouter.get('/', (req, res) => {
  const devolucoes = banco.prepare(`
    SELECT devolucoes.id, devolucoes.venda_id, clientes.nome AS cliente,
      devolucoes.motivo, devolucoes.responsavel, devolucoes.valor, devolucoes.data,
      itens_devolucao.item_venda_id, itens_devolucao.produto_id, produtos.nome AS produto,
      itens_devolucao.quantidade, itens_devolucao.valor AS valor_item
    FROM devolucoes
    JOIN vendas ON vendas.id = devolucoes.venda_id
    LEFT JOIN clientes ON clientes.id = vendas.cliente_id
    JOIN itens_devolucao ON itens_devolucao.devolucao_id = devolucoes.id
    JOIN produtos ON produtos.id = itens_devolucao.produto_id
    ORDER BY devolucoes.data DESC, devolucoes.id DESC
  `).all();
  res.status(200).json({ data: devolucoes });
});

devolucoesRouter.post('/', (req, res) => {
  const vendaId = validarId(req.body?.venda_id, 'venda_id');
  const itemVendaId = validarId(req.body?.item_venda_id, 'item_venda_id');
  const quantidade = Number(req.body?.quantidade);
  const motivo = validarTexto(req.body?.motivo, 'motivo', true, 500);
  const responsavel = validarTexto(req.body?.responsavel ?? 'Aplicativo', 'responsavel', true, 120);
  if (!Number.isFinite(quantidade) || quantidade <= 0) throw new ApiError(400, 'QUANTIDADE_INVALIDA', 'Informe uma quantidade maior que zero.');

  const item = banco.prepare(`
    SELECT itens_venda.id, itens_venda.venda_id, itens_venda.produto_id,
      itens_venda.quantidade, itens_venda.preco_unitario, produtos.nome AS produto
    FROM itens_venda JOIN produtos ON produtos.id = itens_venda.produto_id
    WHERE itens_venda.id = ? AND itens_venda.venda_id = ?
  `).get(itemVendaId, vendaId);
  if (!item) throw new ApiError(404, 'ITEM_NAO_ENCONTRADO', 'O item não pertence à venda informada.');
  const devolvida = banco.prepare('SELECT COALESCE(SUM(quantidade), 0) AS quantidade FROM itens_devolucao WHERE item_venda_id = ?').get(itemVendaId).quantidade;
  if (quantidade > item.quantidade - devolvida) throw new ApiError(400, 'QUANTIDADE_EXCEDIDA', 'A quantidade supera o saldo ainda não devolvido deste item.');
  const valor = quantidade * item.preco_unitario;
  if (valor <= 0) throw new ApiError(400, 'VALOR_INVALIDO', 'O item precisa ter valor maior que zero para registrar a devolução.');

  const id = executarTransacao(() => {
    const devolucao = banco.prepare('INSERT INTO devolucoes (venda_id, motivo, responsavel, valor) VALUES (?, ?, ?, ?)')
      .run(vendaId, motivo, responsavel, valor);
    const devolucaoId = Number(devolucao.lastInsertRowid);
    banco.prepare(`
      INSERT INTO itens_devolucao (devolucao_id, item_venda_id, produto_id, quantidade, valor)
      VALUES (?, ?, ?, ?, ?)
    `).run(devolucaoId, itemVendaId, item.produto_id, quantidade, valor);
    banco.prepare('UPDATE produtos SET quantidade_estoque = quantidade_estoque + ? WHERE id = ?')
      .run(quantidade, item.produto_id);
    banco.prepare('UPDATE vendas SET total = MAX(total - ?, 0) WHERE id = ?').run(valor, vendaId);
    registrarHistorico({ entidade: 'DEVOLUCAO', entidadeId: devolucaoId, acao: 'REGISTRADA', responsavel, descricao: `${quantidade} unidade(s) de ${item.produto} devolvida(s) na venda #${vendaId}; valor ${valor.toFixed(2)}.` });
    return devolucaoId;
  })();
  res.status(201).json({ data: { id, venda_id: vendaId, item_venda_id: itemVendaId, produto_id: item.produto_id, produto: item.produto, quantidade, valor, motivo, responsavel } });
});

estoqueRouter.get('/movimentacoes', (req, res) => {
  const ajustes = banco.prepare(`
    SELECT ajustes_estoque.id, ajustes_estoque.produto_id, produtos.nome AS produto,
      ajustes_estoque.variacao, ajustes_estoque.motivo, ajustes_estoque.responsavel, ajustes_estoque.data
    FROM ajustes_estoque JOIN produtos ON produtos.id = ajustes_estoque.produto_id
    ORDER BY ajustes_estoque.data DESC, ajustes_estoque.id DESC
  `).all();
  res.status(200).json({ data: ajustes });
});

estoqueRouter.post('/ajustes', (req, res) => {
  const produtoId = validarId(req.body?.produto_id, 'produto_id');
  const variacao = Number(req.body?.variacao);
  const motivo = validarTexto(req.body?.motivo, 'motivo', true, 300);
  const responsavel = validarTexto(req.body?.responsavel ?? 'Aplicativo', 'responsavel', true, 120);
  if (!Number.isFinite(variacao) || variacao === 0) throw new ApiError(400, 'VARIACAO_INVALIDA', 'A variação precisa ser diferente de zero.');
  const produto = banco.prepare('SELECT id, nome, quantidade_estoque FROM produtos WHERE id = ?').get(produtoId);
  if (!produto) throw new ApiError(404, 'PRODUTO_NAO_ENCONTRADO', 'Produto não encontrado.');
  if (produto.quantidade_estoque + variacao < 0) throw new ApiError(400, 'ESTOQUE_NEGATIVO', 'O ajuste não pode deixar o estoque abaixo de zero.');

  const id = executarTransacao(() => {
    const registro = banco.prepare(`
      INSERT INTO ajustes_estoque (produto_id, variacao, motivo, responsavel) VALUES (?, ?, ?, ?)
    `).run(produtoId, variacao, motivo, responsavel);
    const ajusteId = Number(registro.lastInsertRowid);
    banco.prepare('UPDATE produtos SET quantidade_estoque = quantidade_estoque + ? WHERE id = ?').run(variacao, produtoId);
    registrarHistorico({ entidade: 'ESTOQUE', entidadeId: ajusteId, acao: 'AJUSTADO', responsavel, descricao: `Estoque de ${produto.nome} ajustado em ${variacao > 0 ? '+' : ''}${variacao}.` });
    return ajusteId;
  })();
  res.status(201).json({ data: { id, produto_id: produtoId, produto: produto.nome, variacao, motivo, responsavel } });
});

historicoRouter.get('/', (req, res) => {
  const registros = banco.prepare(`
    SELECT id, entidade, entidade_id, acao, descricao, responsavel, data
    FROM historico ORDER BY data DESC, id DESC LIMIT 100
  `).all();
  res.status(200).json({ data: registros });
});

relatoriosRouter.get('/resumo', (req, res) => {
  const produtos = banco.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN quantidade_estoque <= 5 THEN 1 ELSE 0 END) AS estoque_baixo FROM produtos WHERE ativo = 1').get();
  const vendas = banco.prepare('SELECT COUNT(*) AS quantidade, COALESCE(SUM(total), 0) AS total FROM vendas').get();
  const devolucoes = banco.prepare('SELECT COALESCE(SUM(valor), 0) AS total FROM devolucoes').get();
  const contas = banco.prepare(`
    SELECT COALESCE(SUM(vendas.total - COALESCE((SELECT SUM(valor) FROM pagamento_aplicacoes WHERE venda_id = vendas.id), 0)), 0) AS total
    FROM vendas WHERE vendas.total > COALESCE((SELECT SUM(valor) FROM pagamento_aplicacoes WHERE venda_id = vendas.id), 0)
      AND vendas.cliente_id IS NOT NULL
  `).get();
  const entradas = banco.prepare('SELECT COUNT(*) AS quantidade FROM entradas').get();
  res.status(200).json({ data: {
    produtos: produtos.total ?? 0,
    estoque_baixo: produtos.estoque_baixo ?? 0,
    vendas: vendas.quantidade,
    total_vendido: vendas.total,
    total_devolvido: devolucoes.total,
    total_a_receber: contas.total,
    entradas: entradas.quantidade,
  } });
});
