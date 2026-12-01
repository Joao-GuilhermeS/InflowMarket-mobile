import { Router } from 'express';
import { banco } from '../database/database.js';
import { ApiError, validarId } from '../lib/validacao.js';

export const entradasRouter = Router();

entradasRouter.get('/', (req, res) => {
  const entradas = banco.prepare(`
    SELECT entradas.id, entradas.criada_em, fornecedores.nome AS fornecedor
    FROM entradas JOIN fornecedores ON fornecedores.id = entradas.fornecedor_id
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

  const criarEntrada = banco.transaction(() => {
    const entrada = banco.prepare('INSERT INTO entradas (fornecedor_id) VALUES (?)').run(fornecedorId);
    const entradaId = Number(entrada.lastInsertRowid);
    banco.prepare('INSERT INTO itens_entrada (entrada_id, produto_id, quantidade) VALUES (?, ?, ?)').run(entradaId, produtoId, quantidade);
    banco.prepare('UPDATE produtos SET quantidade_estoque = quantidade_estoque + ? WHERE id = ?').run(quantidade, produtoId);
    return entradaId;
  });

  const id = criarEntrada();
  res.status(201).json({ data: { id, fornecedor_id: fornecedorId, produto_id: produtoId, quantidade } });
});
