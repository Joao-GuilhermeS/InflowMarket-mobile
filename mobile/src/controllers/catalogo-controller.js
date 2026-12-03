import {
  excluirFornecedorLocal,
  excluirProdutoLocal,
  listarFornecedoresSalvos,
  listarProdutosSalvos,
  salvarFornecedorLocal,
  salvarProdutoLocal,
  substituirFornecedoresSalvos,
  substituirProdutosSalvos,
} from '../models/dados-model';
import { requisicaoApi } from '../services/api';
import { validarFornecedor, validarProduto } from '../models/validacao-model';

export async function listarProdutos(banco) {
  try {
    const produtos = await requisicaoApi('/api/produtos');
    await substituirProdutosSalvos(banco, produtos);
    return produtos;
  } catch (erro) {
    const salvos = await listarProdutosSalvos(banco);
    if (salvos.length) return salvos;
    throw erro;
  }
}

export async function criarProduto(banco, dados) {
  const produto = await requisicaoApi('/api/produtos', { method: 'POST', body: validarProduto(dados) });
  await salvarProdutoLocal(banco, produto);
  return produto;
}

export async function atualizarProduto(banco, id, dados) {
  const produto = await requisicaoApi(`/api/produtos/${id}`, { method: 'PUT', body: validarProduto(dados) });
  await salvarProdutoLocal(banco, produto);
  return produto;
}

export async function excluirProduto(banco, id) {
  await requisicaoApi(`/api/produtos/${id}`, { method: 'DELETE' });
  await excluirProdutoLocal(banco, id);
}

export async function listarFornecedores(banco) {
  try {
    const fornecedores = await requisicaoApi('/api/fornecedores');
    await substituirFornecedoresSalvos(banco, fornecedores);
    return fornecedores;
  } catch (erro) {
    const salvos = await listarFornecedoresSalvos(banco);
    if (salvos.length) return salvos;
    throw erro;
  }
}

export async function criarFornecedor(banco, dados) {
  const fornecedor = await requisicaoApi('/api/fornecedores', { method: 'POST', body: validarFornecedor(dados) });
  await salvarFornecedorLocal(banco, fornecedor);
  return fornecedor;
}

export async function atualizarFornecedor(banco, id, dados) {
  const fornecedor = await requisicaoApi(`/api/fornecedores/${id}`, { method: 'PUT', body: validarFornecedor(dados) });
  await salvarFornecedorLocal(banco, fornecedor);
  return fornecedor;
}

export async function excluirFornecedor(banco, id) {
  await requisicaoApi(`/api/fornecedores/${id}`, { method: 'DELETE' });
  await excluirFornecedorLocal(banco, id);
}
