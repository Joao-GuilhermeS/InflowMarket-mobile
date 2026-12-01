import {
  atualizarProdutoSalvo,
  excluirProdutoSalvo,
  listarProdutosSalvos,
  substituirProdutosSalvos,
} from '../repositories/produto-repository';
import { requisicaoApi } from './api';

export async function listarProdutos(banco) {
  try {
    const produtos = await requisicaoApi('/api/produtos');
    await substituirProdutosSalvos(banco, produtos);
    return produtos;
  } catch (erro) {
    const salvos = await listarProdutosSalvos(banco);
    if (salvos.length > 0) return salvos;
    throw erro;
  }
}

export async function criarProduto(banco, dados) {
  const produto = await requisicaoApi('/api/produtos', { method: 'POST', body: dados });
  await atualizarProdutoSalvo(banco, produto);
  return produto;
}

export async function atualizarProduto(banco, id, dados) {
  const produto = await requisicaoApi(`/api/produtos/${id}`, { method: 'PUT', body: dados });
  await atualizarProdutoSalvo(banco, produto);
  return produto;
}

export async function excluirProduto(banco, id) {
  await requisicaoApi(`/api/produtos/${id}`, { method: 'DELETE' });
  await excluirProdutoSalvo(banco, id);
}
