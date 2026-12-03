import {
  listarAjustesEstoqueSalvos,
  listarCobrancasSalvas,
  listarContasReceberSalvas,
  listarDevolucoesSalvas,
  listarEntradasSalvas,
  listarHistoricoSalvo,
  listarProdutosSalvos,
  listarVendasSalvas,
  salvarCobrancaLocal,
  salvarDevolucaoLocal,
  salvarAjusteEstoqueLocal,
  substituirAjustesEstoqueSalvos,
  substituirCobrancasSalvas,
  substituirContasReceberSalvas,
  substituirDevolucoesSalvas,
  substituirHistoricoSalvo,
  substituirProdutosSalvos,
  substituirVendasSalvas,
} from '../models/dados-model';
import { requisicaoApi } from '../services/api';
import { validarAjusteEstoque, validarCobranca, validarDevolucao } from '../models/validacao-model';

export async function listarCobrancas(banco) {
  try {
    const cobrancas = await requisicaoApi('/api/cobrancas');
    await substituirCobrancasSalvas(banco, cobrancas);
    return cobrancas;
  } catch (erro) {
    const salvas = await listarCobrancasSalvas(banco);
    if (salvas.length) return salvas;
    throw erro;
  }
}

export async function criarCobranca(banco, dados) {
  const cobranca = await requisicaoApi('/api/cobrancas', { method: 'POST', body: validarCobranca(dados) });
  await salvarCobrancaLocal(banco, cobranca);
  return cobranca;
}

export async function listarDevolucoes(banco) {
  try {
    const devolucoes = await requisicaoApi('/api/devolucoes');
    await substituirDevolucoesSalvas(banco, devolucoes);
    return devolucoes;
  } catch (erro) {
    const salvas = await listarDevolucoesSalvas(banco);
    if (salvas.length) return salvas;
    throw erro;
  }
}

export async function criarDevolucao(banco, dados) {
  const devolucao = await requisicaoApi('/api/devolucoes', { method: 'POST', body: validarDevolucao(dados) });
  await salvarDevolucaoLocal(banco, devolucao);
  await sincronizarProdutos(banco);
  await sincronizarVendas(banco);
  await sincronizarContas(banco);
  return devolucao;
}

export async function listarAjustesEstoque(banco) {
  try {
    const ajustes = await requisicaoApi('/api/estoque/movimentacoes');
    await substituirAjustesEstoqueSalvos(banco, ajustes);
    return ajustes;
  } catch (erro) {
    const salvos = await listarAjustesEstoqueSalvos(banco);
    if (salvos.length) return salvos;
    throw erro;
  }
}

export async function ajustarEstoque(banco, dados) {
  const dadosValidados = validarAjusteEstoque(dados);
  const produtos = await listarProdutosSalvos(banco);
  const produto = produtos.find((registro) => Number(registro.id) === dadosValidados.produto_id);
  if (produto && Number(produto.quantidade_estoque) + dadosValidados.variacao < 0) {
    throw new Error('O ajuste não pode deixar o estoque abaixo de zero.');
  }
  const ajuste = await requisicaoApi('/api/estoque/ajustes', { method: 'POST', body: dadosValidados });
  await salvarAjusteEstoqueLocal(banco, ajuste);
  await sincronizarProdutos(banco);
  return ajuste;
}

export async function listarHistorico(banco) {
  try {
    const registros = await requisicaoApi('/api/historico');
    await substituirHistoricoSalvo(banco, registros);
    return registros;
  } catch (erro) {
    const salvos = await listarHistoricoSalvo(banco);
    if (salvos.length) return salvos;
    throw erro;
  }
}

export async function obterRelatorio(banco) {
  try {
    return await requisicaoApi('/api/relatorios/resumo');
  } catch {
    const [produtos, entradas, vendas, devolucoes, contas] = await Promise.all([
      listarProdutosSalvos(banco), listarEntradasSalvas(banco),
      listarVendasSalvas(banco), listarDevolucoesSalvas(banco), listarContasReceberSalvas(banco),
    ]);
    return {
      produtos: produtos.length,
      estoque_baixo: produtos.filter((produto) => Number(produto.quantidade_estoque) <= 5).length,
      entradas: entradas.length,
      vendas: vendas.length,
      total_vendido: vendas.reduce((total, venda) => total + Number(venda.total), 0),
      total_devolvido: devolucoes.reduce((total, devolucao) => total + Number(devolucao.valor), 0),
      total_a_receber: contas.reduce((total, conta) => total + Number(conta.saldo), 0),
    };
  }
}

async function sincronizarProdutos(banco) {
  try {
    const produtos = await requisicaoApi('/api/produtos');
    await substituirProdutosSalvos(banco, produtos);
  } catch {
    // A próxima leitura tentará atualizar a cópia local novamente.
  }
}

async function sincronizarVendas(banco) {
  try {
    const vendas = await requisicaoApi('/api/vendas');
    await substituirVendasSalvas(banco, vendas);
  } catch {
    // A próxima leitura tentará atualizar a cópia local novamente.
  }
}

async function sincronizarContas(banco) {
  try {
    const resultado = await requisicaoApi('/api/financeiro');
    await substituirContasReceberSalvas(banco, resultado.contas);
  } catch {
    // A próxima leitura tentará atualizar a cópia local novamente.
  }
}
