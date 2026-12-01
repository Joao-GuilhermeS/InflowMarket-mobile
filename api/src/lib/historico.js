import { banco } from '../database/database.js';

export function registrarHistorico({ entidade, entidadeId, acao, descricao, responsavel = 'Aplicativo' }) {
  banco.prepare(`
    INSERT INTO historico (entidade, entidade_id, acao, descricao, responsavel)
    VALUES (?, ?, ?, ?, ?)
  `).run(entidade, entidadeId, acao, descricao, responsavel);
}
