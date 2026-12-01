import { Router } from 'express';
import { banco } from '../database/database.js';
import { ApiError, validarId } from '../lib/validacao.js';
import { registrarHistorico } from '../lib/historico.js';
import { executarTransacao } from '../lib/transacao.js';

export const vendasRouter = Router();

function resumoVenda(id) {
  return banco.prepare(`
    SELECT vendas.id, vendas.cliente_id, clientes.nome AS cliente, vendas.data,
      vendas.vence_em, vendas.total, vendas.forma_pagamento, vendas.prazo_dias,
      MIN(vendas.total, COALESCE(SUM(pagamento_aplicacoes.valor), 0)) AS valor_pago,
      MAX(vendas.total - COALESCE((
        SELECT SUM(aplicacao.valor) FROM pagamento_aplicacoes AS aplicacao
        WHERE aplicacao.venda_id = vendas.id
      ), 0), 0) AS saldo,
      CASE
        WHEN vendas.total <= COALESCE(SUM(pagamento_aplicacoes.valor), 0) THEN 'PAGA'
        WHEN vendas.vence_em IS NOT NULL AND vendas.vence_em < date('now') THEN 'VENCIDA'
        WHEN COALESCE(SUM(pagamento_aplicacoes.valor), 0) > 0 THEN 'PARCIAL'
        ELSE 'ABERTA'
      END AS status
    FROM vendas
    LEFT JOIN clientes ON clientes.id = vendas.cliente_id
    LEFT JOIN pagamento_aplicacoes ON pagamento_aplicacoes.venda_id = vendas.id
    WHERE vendas.id = ?
    GROUP BY vendas.id
  `).get(id);
}

export function obterVendaDetalhada(id) {
  const venda = resumoVenda(id);
  if (!venda) return null;
  const itens = banco.prepare(`
    SELECT itens_venda.id, itens_venda.produto_id, produtos.nome AS produto,
      produtos.unidade, itens_venda.quantidade, itens_venda.preco_unitario, itens_venda.total
    FROM itens_venda JOIN produtos ON produtos.id = itens_venda.produto_id
    WHERE itens_venda.venda_id = ? ORDER BY itens_venda.id
  `).all(id);
  return { ...venda, itens };
}

export function listarVendas() {
  const ids = banco.prepare('SELECT id FROM vendas ORDER BY data DESC, id DESC').all();
  return ids.map(({ id }) => resumoVenda(id));
}

vendasRouter.get('/', (req, res) => {
  res.status(200).json({ data: listarVendas() });
});

vendasRouter.get('/:id', (req, res) => {
  const id = validarId(req.params.id);
  const venda = obterVendaDetalhada(id);
  if (!venda) throw new ApiError(404, 'VENDA_NAO_ENCONTRADA', 'Venda não encontrada.');
  res.status(200).json({ data: venda });
});

vendasRouter.post('/', (req, res) => {
  const corpo = req.body;
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
    throw new ApiError(400, 'CORPO_INVALIDO', 'Envie os dados da venda em um objeto JSON.');
  }
  if (!Array.isArray(corpo.itens) || corpo.itens.length === 0 || corpo.itens.length > 30) {
    throw new ApiError(400, 'ITENS_INVALIDOS', 'A venda precisa ter entre 1 e 30 itens.');
  }

  const clienteId = corpo.cliente_id === undefined || corpo.cliente_id === null || corpo.cliente_id === ''
    ? null
    : validarId(corpo.cliente_id, 'cliente_id');
  if (clienteId && !banco.prepare('SELECT id FROM clientes WHERE id = ?').get(clienteId)) {
    throw new ApiError(404, 'CLIENTE_NAO_ENCONTRADO', 'Cliente não encontrado.');
  }

  const forma = corpo.forma_pagamento;
  if (!['DINHEIRO', 'PIX', 'CARTAO', 'PRAZO'].includes(forma)) {
    throw new ApiError(400, 'FORMA_INVALIDA', 'forma_pagamento deve ser DINHEIRO, PIX, CARTAO ou PRAZO.');
  }
  if (forma === 'PRAZO' && !clienteId) {
    throw new ApiError(400, 'CLIENTE_OBRIGATORIO', 'Selecione um cliente para registrar uma venda a prazo.');
  }
  const prazo = corpo.prazo_dias === undefined ? (forma === 'PRAZO' ? 7 : 0) : Number(corpo.prazo_dias);
  if (!Number.isInteger(prazo) || prazo < 0 || prazo > 90 || (forma === 'PRAZO' && prazo === 0)) {
    throw new ApiError(400, 'PRAZO_INVALIDO', 'Informe um prazo entre 1 e 90 dias para venda a prazo.');
  }

  const itens = corpo.itens.map((item) => {
    const produtoId = validarId(item?.produto_id, 'produto_id');
    const quantidade = Number(item?.quantidade);
    const precoUnitario = Number(item?.preco_unitario);
    if (!Number.isFinite(quantidade) || quantidade <= 0) throw new ApiError(400, 'QUANTIDADE_INVALIDA', 'A quantidade deve ser maior que zero.');
    if (!Number.isFinite(precoUnitario) || precoUnitario < 0) throw new ApiError(400, 'PRECO_INVALIDO', 'O preço deve ser um número não negativo.');
    const produto = banco.prepare('SELECT id FROM produtos WHERE id = ?').get(produtoId);
    if (!produto) throw new ApiError(404, 'PRODUTO_NAO_ENCONTRADO', 'Um produto da venda não foi encontrado.');
    return { produtoId, quantidade, precoUnitario, total: quantidade * precoUnitario };
  });
  const total = itens.reduce((soma, item) => soma + item.total, 0);
  if (total <= 0) throw new ApiError(400, 'TOTAL_INVALIDO', 'O total da venda deve ser maior que zero.');
  const venceEm = prazo > 0 ? new Date(Date.now() + prazo * 86400000).toISOString().slice(0, 10) : null;

  const criarVenda = () => executarTransacao(() => {
    const resultado = banco.prepare(`
      INSERT INTO vendas (cliente_id, vence_em, total, forma_pagamento, prazo_dias)
      VALUES (?, ?, ?, ?, ?)
    `).run(clienteId, venceEm, total, forma, prazo);
    const vendaId = Number(resultado.lastInsertRowid);
    for (const item of itens) {
      const produto = banco.prepare('SELECT quantidade_estoque FROM produtos WHERE id = ?').get(item.produtoId);
      if (!produto || produto.quantidade_estoque < item.quantidade) {
        throw new ApiError(400, 'ESTOQUE_INSUFICIENTE', 'O estoque foi alterado e não cobre a quantidade solicitada.');
      }
      banco.prepare(`
        INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unitario, total)
        VALUES (?, ?, ?, ?, ?)
      `).run(vendaId, item.produtoId, item.quantidade, item.precoUnitario, item.total);
      banco.prepare('UPDATE produtos SET quantidade_estoque = quantidade_estoque - ? WHERE id = ?')
        .run(item.quantidade, item.produtoId);
    }

    if (forma !== 'PRAZO') {
      const pagamento = banco.prepare(`
        INSERT INTO pagamentos (cliente_id, valor, forma, observacao)
        VALUES (?, ?, ?, 'Pagamento realizado junto com a venda')
      `).run(clienteId, total, forma);
      banco.prepare('INSERT INTO pagamento_aplicacoes (pagamento_id, venda_id, valor) VALUES (?, ?, ?)')
        .run(Number(pagamento.lastInsertRowid), vendaId, total);
    }
    registrarHistorico({ entidade: 'VENDA', entidadeId: vendaId, acao: 'CRIADA', descricao: `Venda registrada no valor de ${total.toFixed(2)}.` });
    return vendaId;
  });

  const id = criarVenda();
  res.status(201).json({ data: obterVendaDetalhada(id) });
});
