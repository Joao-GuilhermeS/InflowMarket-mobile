import { ApiError, validarId, validarTexto } from '../lib/validacao.js';
import { banco } from '../database/database.js';
import { Router } from 'express';
import { registrarHistorico } from '../lib/historico.js';

export function criarRotasCatalogo(tabela, campos) {
  const rotas = Router();
  const colunaLista = campos.map((campo) => campo.nome).join(', ');
  const converter = (registro) => ['produtos', 'usuarios'].includes(tabela)
    ? { ...registro, ativo: Boolean(registro.ativo) }
    : registro;

  rotas.get('/', (req, res) => {
    const registros = banco.prepare(`SELECT id, ${colunaLista} FROM ${tabela} ORDER BY nome COLLATE NOCASE`).all();
    res.status(200).json({ data: registros.map(converter) });
  });

  rotas.get('/:id', (req, res) => {
    const id = validarId(req.params.id);
    const registro = banco.prepare(`SELECT id, ${colunaLista} FROM ${tabela} WHERE id = ?`).get(id);
    if (!registro) throw new ApiError(404, 'NAO_ENCONTRADO', 'Cadastro não encontrado.');
    res.status(200).json({ data: converter(registro) });
  });

  rotas.post('/', (req, res) => {
    const valores = campos.map((campo) => campo.ler(req.body?.[campo.nome]));
    const colunas = campos.map((campo) => campo.nome).join(', ');
    const parametros = campos.map(() => '?').join(', ');
    const resultado = banco.prepare(`INSERT INTO ${tabela} (${colunas}) VALUES (${parametros})`).run(...valores);
    const registro = banco.prepare(`SELECT id, ${colunaLista} FROM ${tabela} WHERE id = ?`).get(Number(resultado.lastInsertRowid));
    registrarHistorico({ entidade: tabela.toUpperCase(), entidadeId: registro.id, acao: 'CRIADO', descricao: `Cadastro em ${tabela} criado.` });
    res.status(201).json({ data: converter(registro) });
  });

  rotas.put('/:id', (req, res) => {
    const id = validarId(req.params.id);
    const valores = campos.map((campo) => campo.ler(req.body?.[campo.nome]));
    const atualizacao = campos.map((campo) => `${campo.nome} = ?`).join(', ');
    const resultado = banco.prepare(`UPDATE ${tabela} SET ${atualizacao} WHERE id = ?`).run(...valores, id);
    if (resultado.changes === 0) throw new ApiError(404, 'NAO_ENCONTRADO', 'Cadastro não encontrado.');
    const registro = banco.prepare(`SELECT id, ${colunaLista} FROM ${tabela} WHERE id = ?`).get(id);
    registrarHistorico({ entidade: tabela.toUpperCase(), entidadeId: id, acao: 'ATUALIZADO', descricao: `Cadastro em ${tabela} atualizado.` });
    res.status(200).json({ data: converter(registro) });
  });

  rotas.delete('/:id', (req, res) => {
    const id = validarId(req.params.id);
    const resultado = banco.prepare(`DELETE FROM ${tabela} WHERE id = ?`).run(id);
    if (resultado.changes === 0) throw new ApiError(404, 'NAO_ENCONTRADO', 'Cadastro não encontrado.');
    registrarHistorico({ entidade: tabela.toUpperCase(), entidadeId: id, acao: 'EXCLUIDO', descricao: `Cadastro em ${tabela} excluído.` });
    res.status(200).json({ data: { id, removido: true } });
  });
  return rotas;
}

export const produtosRouter = criarRotasCatalogo('produtos', [
  { nome: 'nome', ler: (valor) => validarTexto(valor, 'nome', true, 150) },
  { nome: 'descricao', ler: (valor) => validarTexto(valor, 'descricao', false, 2000) },
  { nome: 'unidade', ler: (valor) => validarTexto(valor, 'unidade', true, 30) },
  { nome: 'quantidade_estoque', ler: (valor) => {
    if (valor === undefined) return 0;
    if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0) throw new ApiError(400, 'CAMPO_INVALIDO', 'quantidade_estoque deve ser um número não negativo.');
    return valor;
  } },
  { nome: 'ativo', ler: (valor) => {
    if (valor === undefined) return 1;
    if (typeof valor !== 'boolean') throw new ApiError(400, 'CAMPO_INVALIDO', 'ativo deve ser verdadeiro ou falso.');
    return valor ? 1 : 0;
  } },
]);

export const fornecedoresRouter = criarRotasCatalogo('fornecedores', [
  { nome: 'nome', ler: (valor) => validarTexto(valor, 'nome', true, 150) },
  { nome: 'telefone', ler: (valor) => validarTexto(valor, 'telefone', false, 30) },
  { nome: 'email', ler: (valor) => validarTexto(valor, 'email', false, 150) },
]);
