import { Router } from 'express';
import { banco } from '../database/database.js';
import { ApiError, validarId } from '../lib/validacao.js';
import { registrarHistorico } from '../lib/historico.js';
import { executarTransacao } from '../lib/transacao.js';

export const entradasRouter = Router();

entradasRouter.get('/', (req, res) => {
  const entradas = banco.prepare(`
    SELECT entradas.id, entradas.criada_em, entradas.fornecedor_id,
      itens_entrada.produto_id,
      fornecedores.nome AS fornecedor, produtos.nome AS produto, itens_entrada.quantidade
    FROM entradas
    JOIN fornecedores ON fornecedores.id = entradas.fornecedor_id
    JOIN itens_entrada ON itens_entrada.entrada_id = entradas.id
    JOIN produtos ON produtos.id = itens_entrada.produto_id
    ORDER BY entradas.id DESC
  `).all();
  res.status(200).json({ data: entradas });
});

entradasRouter.post('/', (req, res) => {
  const fornecedorId = validarId(req.body?.fornecedor_id);
  const produtoId = validarId(req.body?.produto_id);
  const quantidade = req.body?.quantidade;
  if (typeof quantidade !== 'number' || !Number.isFinite(quantidade) || quantidade <= 0) {
    throw new ApiError(400, 'QUANTIDADE_INVALIDA', 'quantidade deve ser um número maior que zero.');
  }

  const fornecedor = banco.prepare('SELECT id FROM fornecedores WHERE id = ?').get(fornecedorId);
  const produto = banco.prepare('SELECT id FROM produtos WHERE id = ?').get(produtoId);
  if (!fornecedor || !produto) throw new ApiError(404, 'RELACAO_NAO_ENCONTRADA', 'Informe um fornecedor e um produto cadastrados.');

  const criarEntrada = () => executarTransacao(() => {
    const entrada = banco.prepare('INSERT INTO entradas (fornecedor_id) VALUES (?)').run(fornecedorId);
    const entradaId = Number(entrada.lastInsertRowid);
    banco.prepare('INSERT INTO itens_entrada (entrada_id, produto_id, quantidade) VALUES (?, ?, ?)').run(entradaId, produtoId, quantidade);
    banco.prepare('UPDATE produtos SET quantidade_estoque = quantidade_estoque + ? WHERE id = ?').run(quantidade, produtoId);
    registrarHistorico({ entidade: 'ENTRADA', entidadeId: entradaId, acao: 'REGISTRADA', descricao: `Entrada de ${quantidade} unidade(s) do produto #${produtoId}.` });
    return entradaId;
  });

  const id = criarEntrada();
  const entrada = banco.prepare(`
    SELECT entradas.id, entradas.criada_em, entradas.fornecedor_id,
      itens_entrada.produto_id,
      fornecedores.nome AS fornecedor, produtos.nome AS produto, itens_entrada.quantidade
    FROM entradas
    JOIN fornecedores ON fornecedores.id = entradas.fornecedor_id
    JOIN itens_entrada ON itens_entrada.entrada_id = entradas.id
    JOIN produtos ON produtos.id = itens_entrada.produto_id
    WHERE entradas.id = ?
  `).get(id);
  res.status(201).json({ data: entrada });
});

entradasRouter.put('/:id', (req, res) => {
  const id = validarId(req.params.id);
  const fornecedorId = validarId(req.body?.fornecedor_id, 'fornecedor_id');
  const produtoId = validarId(req.body?.produto_id, 'produto_id');
  const quantidade = req.body?.quantidade;
  if (typeof quantidade !== 'number' || !Number.isFinite(quantidade) || quantidade <= 0) {
    throw new ApiError(400, 'QUANTIDADE_INVALIDA', 'quantidade deve ser um número maior que zero.');
  }

  const atual = banco.prepare(`
    SELECT entradas.id, entradas.fornecedor_id, itens_entrada.produto_id, itens_entrada.quantidade
    FROM entradas JOIN itens_entrada ON itens_entrada.entrada_id = entradas.id
    WHERE entradas.id = ?
  `).get(id);
  if (!atual) throw new ApiError(404, 'ENTRADA_NAO_ENCONTRADA', 'Entrada não encontrada.');
  const fornecedor = banco.prepare('SELECT id FROM fornecedores WHERE id = ?').get(fornecedorId);
  const produto = banco.prepare('SELECT id FROM produtos WHERE id = ?').get(produtoId);
  if (!fornecedor || !produto) throw new ApiError(404, 'RELACAO_NAO_ENCONTRADA', 'Informe um fornecedor e um produto cadastrados.');

  executarTransacao(() => {
    banco.prepare('UPDATE produtos SET quantidade_estoque = quantidade_estoque - ? WHERE id = ?').run(atual.quantidade, atual.produto_id);
    banco.prepare('UPDATE produtos SET quantidade_estoque = quantidade_estoque + ? WHERE id = ?').run(quantidade, produtoId);
    banco.prepare('UPDATE entradas SET fornecedor_id = ? WHERE id = ?').run(fornecedorId, id);
    banco.prepare('UPDATE itens_entrada SET produto_id = ?, quantidade = ? WHERE entrada_id = ?').run(produtoId, quantidade, id);
    registrarHistorico({ entidade: 'ENTRADA', entidadeId: id, acao: 'ATUALIZADA', descricao: `Entrada recalculada para ${quantidade} unidade(s) do produto #${produtoId}.` });
  });
  const entrada = banco.prepare(`
    SELECT entradas.id, entradas.criada_em, entradas.fornecedor_id,
      itens_entrada.produto_id, fornecedores.nome AS fornecedor,
      produtos.nome AS produto, itens_entrada.quantidade
    FROM entradas
    JOIN fornecedores ON fornecedores.id = entradas.fornecedor_id
    JOIN itens_entrada ON itens_entrada.entrada_id = entradas.id
    JOIN produtos ON produtos.id = itens_entrada.produto_id
    WHERE entradas.id = ?
  `).get(id);
  res.status(200).json({ data: entrada });
});

entradasRouter.delete('/:id', (req, res) => {
  const id = validarId(req.params.id);
  const atual = banco.prepare(`
    SELECT entradas.id, itens_entrada.produto_id, itens_entrada.quantidade
    FROM entradas JOIN itens_entrada ON itens_entrada.entrada_id = entradas.id
    WHERE entradas.id = ?
  `).get(id);
  if (!atual) throw new ApiError(404, 'ENTRADA_NAO_ENCONTRADA', 'Entrada não encontrada.');

  executarTransacao(() => {
    banco.prepare('UPDATE produtos SET quantidade_estoque = quantidade_estoque - ? WHERE id = ?').run(atual.quantidade, atual.produto_id);
    banco.prepare('DELETE FROM entradas WHERE id = ?').run(id);
    registrarHistorico({ entidade: 'ENTRADA', entidadeId: id, acao: 'EXCLUIDA', descricao: `Entrada removida; ${atual.quantidade} unidade(s) retornaram do estoque.` });
  });
  res.status(200).json({ data: { id, removida: true } });
});
