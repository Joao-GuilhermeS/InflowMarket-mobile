import { Router } from 'express';
import { banco } from '../database/database.js';
import { ApiError, validarId } from '../lib/validacao.js';
import { registrarHistorico } from '../lib/historico.js';
import { executarTransacao } from '../lib/transacao.js';
import { listarVendas, obterVendaDetalhada } from './vendas.js';

export const financeiroRouter = Router();
export const romaneiosRouter = Router();

financeiroRouter.get('/', (req, res) => {
  const contas = banco.prepare(`
    SELECT vendas.id AS venda_id, vendas.cliente_id, clientes.nome AS cliente,
      vendas.data, vendas.vence_em, vendas.total, vendas.forma_pagamento,
      COALESCE((SELECT SUM(valor) FROM pagamento_aplicacoes WHERE venda_id = vendas.id), 0) AS valor_pago
    FROM vendas JOIN clientes ON clientes.id = vendas.cliente_id
    WHERE vendas.total > COALESCE((SELECT SUM(valor) FROM pagamento_aplicacoes WHERE venda_id = vendas.id), 0)
    ORDER BY vendas.data, vendas.id
  `).all().map((conta) => ({
    ...conta,
    saldo: Math.max(0, conta.total - conta.valor_pago),
    status: conta.vence_em && conta.vence_em < new Date().toISOString().slice(0, 10) ? 'VENCIDA' : (conta.valor_pago > 0 ? 'PARCIAL' : 'ABERTA'),
  }));
  const totalEmAberto = contas.reduce((soma, conta) => soma + conta.saldo, 0);
  res.status(200).json({ data: { contas, total_em_aberto: totalEmAberto } });
});

financeiroRouter.get('/pagamentos', (req, res) => {
  const pagamentos = banco.prepare(`
    SELECT pagamentos.id, pagamentos.cliente_id, clientes.nome AS cliente,
      pagamentos.valor, pagamentos.forma, pagamentos.data, pagamentos.observacao
    FROM pagamentos LEFT JOIN clientes ON clientes.id = pagamentos.cliente_id
    ORDER BY pagamentos.data DESC, pagamentos.id DESC
  `).all();
  res.status(200).json({ data: pagamentos });
});

financeiroRouter.post('/pagamentos', (req, res) => {
  const clienteId = validarId(req.body?.cliente_id, 'cliente_id');
  const valor = Number(req.body?.valor);
  const forma = req.body?.forma;
  const observacao = typeof req.body?.observacao === 'string' ? req.body.observacao.trim().slice(0, 300) : null;
  if (!Number.isFinite(valor) || valor <= 0) throw new ApiError(400, 'VALOR_INVALIDO', 'O valor do pagamento deve ser maior que zero.');
  if (!['DINHEIRO', 'PIX', 'CARTAO'].includes(forma)) throw new ApiError(400, 'FORMA_INVALIDA', 'Informe dinheiro, PIX ou cartão.');

  const cliente = banco.prepare('SELECT id FROM clientes WHERE id = ?').get(clienteId);
  if (!cliente) throw new ApiError(404, 'CLIENTE_NAO_ENCONTRADO', 'Cliente não encontrado.');
  const contasAbertas = banco.prepare(`
    SELECT vendas.id, vendas.total,
      COALESCE((SELECT SUM(valor) FROM pagamento_aplicacoes WHERE venda_id = vendas.id), 0) AS valor_pago
    FROM vendas
    WHERE vendas.cliente_id = ?
      AND vendas.total > COALESCE((SELECT SUM(valor) FROM pagamento_aplicacoes WHERE venda_id = vendas.id), 0)
    ORDER BY vendas.data ASC, vendas.id ASC
  `).all(clienteId);
  const saldoTotal = contasAbertas.reduce((soma, conta) => soma + conta.total - conta.valor_pago, 0);
  if (!contasAbertas.length || valor > saldoTotal + 0.0001) {
    throw new ApiError(400, 'VALOR_ACIMA_DO_SALDO', 'O pagamento não pode superar o saldo em aberto do cliente.');
  }

  const resultado = executarTransacao(() => {
    const pagamento = banco.prepare(`
      INSERT INTO pagamentos (cliente_id, valor, forma, observacao) VALUES (?, ?, ?, ?)
    `).run(clienteId, valor, forma, observacao);
    const pagamentoId = Number(pagamento.lastInsertRowid);
    let restante = valor;
    const aplicacoes = [];
    for (const conta of contasAbertas) {
      if (restante <= 0.0001) break;
      const saldo = conta.total - conta.valor_pago;
      const aplicado = Math.min(restante, saldo);
      banco.prepare('INSERT INTO pagamento_aplicacoes (pagamento_id, venda_id, valor) VALUES (?, ?, ?)')
        .run(pagamentoId, conta.id, aplicado);
      aplicacoes.push({ venda_id: conta.id, valor: aplicado });
      restante -= aplicado;
    }
    registrarHistorico({ entidade: 'PAGAMENTO', entidadeId: pagamentoId, acao: 'REGISTRADO', descricao: `Recebimento de ${valor.toFixed(2)} aplicado a ${aplicacoes.length} venda(s).` });
    return { pagamentoId, aplicacoes };
  });

  res.status(201).json({ data: { id: resultado.pagamentoId, cliente_id: clienteId, valor, forma, aplicacoes: resultado.aplicacoes } });
});

romaneiosRouter.get('/', (req, res) => {
  res.status(200).json({ data: listarVendas() });
});

romaneiosRouter.get('/:id', (req, res) => {
  const id = validarId(req.params.id);
  const venda = obterVendaDetalhada(id);
  if (!venda) throw new ApiError(404, 'ROMANEIO_NAO_ENCONTRADO', 'Venda não encontrada para gerar o romaneio.');
  res.status(200).json({ data: venda });
});
