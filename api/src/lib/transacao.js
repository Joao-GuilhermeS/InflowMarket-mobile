import { banco } from '../database/database.js';

export function executarTransacao(operacao) {
  banco.exec('BEGIN IMMEDIATE;');
  try {
    const resultado = operacao();
    banco.exec('COMMIT;');
    return resultado;
  } catch (erro) {
    banco.exec('ROLLBACK;');
    throw erro;
  }
}
