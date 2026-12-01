import { criarRotasCatalogo } from './catalogo.js';
import { ApiError, validarTexto } from '../lib/validacao.js';

function validarEmail(valor) {
  const email = validarTexto(valor, 'email', false, 150);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    throw new ApiError(400, 'CAMPO_INVALIDO', 'email deve ser válido.');
  }
  return email;
}

export const clientesRouter = criarRotasCatalogo('clientes', [
  { nome: 'nome', ler: (valor) => validarTexto(valor, 'nome', true, 150) },
  { nome: 'telefone', ler: (valor) => validarTexto(valor, 'telefone', false, 30) },
  { nome: 'email', ler: validarEmail },
]);

export const usuariosRouter = criarRotasCatalogo('usuarios', [
  { nome: 'nome', ler: (valor) => validarTexto(valor, 'nome', true, 150) },
  { nome: 'email', ler: validarEmail },
  { nome: 'perfil', ler: (valor) => {
    const perfil = valor === undefined ? 'VENDEDOR' : validarTexto(valor, 'perfil', true, 20);
    if (!['GERENTE', 'VENDEDOR'].includes(perfil)) {
      throw new ApiError(400, 'PERFIL_INVALIDO', 'perfil deve ser GERENTE ou VENDEDOR.');
    }
    return perfil;
  } },
  { nome: 'ativo', ler: (valor) => {
    if (valor === undefined) return 1;
    if (typeof valor !== 'boolean') throw new ApiError(400, 'CAMPO_INVALIDO', 'ativo deve ser verdadeiro ou falso.');
    return valor ? 1 : 0;
  } },
]);
