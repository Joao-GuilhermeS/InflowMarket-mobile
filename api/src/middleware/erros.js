import { ApiError } from '../lib/validacao.js';

export function rotaNaoEncontrada(req, res) {
  res.status(404).json({ error: { code: 'ROTA_NAO_ENCONTRADA', message: 'A rota solicitada não existe.' } });
}

export function tratarErro(erro, req, res, next) {
  if (res.headersSent) return next(erro);
  if (erro instanceof SyntaxError && erro.status === 400) {
    return res.status(400).json({ error: { code: 'JSON_INVALIDO', message: 'O corpo da requisição contém JSON inválido.' } });
  }
  if (erro instanceof ApiError) {
    return res.status(erro.status).json({ error: { code: erro.code, message: erro.message } });
  }
  if (erro.code?.includes('SQLITE_CONSTRAINT_FOREIGNKEY')) {
    return res.status(409).json({ error: { code: 'REGISTRO_RELACIONADO', message: 'O cadastro está relacionado a outros registros.' } });
  }
  console.error('Falha na API:', erro.message);
  return res.status(500).json({ error: { code: 'ERRO_INTERNO', message: 'Não foi possível concluir a operação.' } });
}
