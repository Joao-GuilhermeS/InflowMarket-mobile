import {
  excluirEntradaLocal,
  listarEntradasSalvas,
  salvarEntradaLocal,
  substituirEntradasSalvas,
  substituirProdutosSalvos,
} from '../models/dados-model';
import { requisicaoApi } from '../services/api';
import { validarEntrada } from '../models/validacao-model';

export async function listarEntradas(banco) {
  try {
    const entradas = await requisicaoApi('/api/entradas');
    await substituirEntradasSalvas(banco, entradas);
    return entradas;
  } catch (erro) {
    const salvas = await listarEntradasSalvas(banco);
    if (salvas.length) return salvas;
    throw erro;
  }
}

export async function registrarEntrada(banco, dados) {
  const entrada = await requisicaoApi('/api/entradas', { method: 'POST', body: validarEntrada(dados) });
  await salvarEntradaLocal(banco, entrada);
  await sincronizarProdutos(banco);
  return entrada;
}

export async function atualizarEntrada(banco, id, dados) {
  const entrada = await requisicaoApi(`/api/entradas/${id}`, { method: 'PUT', body: validarEntrada(dados) });
  await salvarEntradaLocal(banco, entrada);
  await sincronizarProdutos(banco);
  return entrada;
}

export async function excluirEntrada(banco, id) {
  await requisicaoApi(`/api/entradas/${id}`, { method: 'DELETE' });
  await excluirEntradaLocal(banco, id);
  await sincronizarProdutos(banco);
}

async function sincronizarProdutos(banco) {
  try {
    const produtos = await requisicaoApi('/api/produtos');
    await substituirProdutosSalvos(banco, produtos);
  } catch {
    // As alterações do servidor persistem; o cache sincroniza na próxima leitura.
  }
}
