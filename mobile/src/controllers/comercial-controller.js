import {
  excluirClienteLocal,
  excluirUsuarioLocal,
  listarContasReceberSalvas,
  listarClientesSalvos,
  listarPagamentosSalvos,
  listarProdutosSalvos,
  listarVendasSalvas,
  listarUsuariosSalvos,
  obterVendaSalva,
  salvarPagamentoLocal,
  salvarVendaLocal,
  salvarClienteLocal,
  salvarUsuarioLocal,
  substituirContasReceberSalvas,
  substituirClientesSalvos,
  substituirVendasSalvas,
  substituirUsuariosSalvos,
} from '../models/dados-model';
import { requisicaoApi } from '../services/api';
import { validarCliente, validarPagamento, validarUsuario, validarVenda } from '../models/validacao-model';

export async function listarClientes(banco) {
  try {
    const clientes = await requisicaoApi('/api/clientes');
    await substituirClientesSalvos(banco, clientes);
    return clientes;
  } catch (erro) {
    const salvos = await listarClientesSalvos(banco);
    if (salvos.length) return salvos;
    throw erro;
  }
}

export async function criarCliente(banco, dados) {
  const cliente = await requisicaoApi('/api/clientes', { method: 'POST', body: validarCliente(dados) });
  await salvarClienteLocal(banco, cliente);
  return cliente;
}

export async function atualizarCliente(banco, id, dados) {
  const cliente = await requisicaoApi(`/api/clientes/${id}`, { method: 'PUT', body: validarCliente(dados) });
  await salvarClienteLocal(banco, cliente);
  return cliente;
}

export async function excluirCliente(banco, id) {
  await requisicaoApi(`/api/clientes/${id}`, { method: 'DELETE' });
  await excluirClienteLocal(banco, id);
}

export async function listarUsuarios(banco) {
  try {
    const usuarios = await requisicaoApi('/api/usuarios');
    await substituirUsuariosSalvos(banco, usuarios);
    return usuarios;
  } catch (erro) {
    const salvos = await listarUsuariosSalvos(banco);
    if (salvos.length) return salvos;
    throw erro;
  }
}

export async function criarUsuario(banco, dados) {
  const usuario = await requisicaoApi('/api/usuarios', { method: 'POST', body: validarUsuario(dados) });
  await salvarUsuarioLocal(banco, usuario);
  return usuario;
}

export async function atualizarUsuario(banco, id, dados) {
  const usuario = await requisicaoApi(`/api/usuarios/${id}`, { method: 'PUT', body: validarUsuario(dados) });
  await salvarUsuarioLocal(banco, usuario);
  return usuario;
}

export async function excluirUsuario(banco, id) {
  await requisicaoApi(`/api/usuarios/${id}`, { method: 'DELETE' });
  await excluirUsuarioLocal(banco, id);
}

export async function listarVendas(banco) {
  try {
    const vendas = await requisicaoApi('/api/vendas');
    await substituirVendasSalvas(banco, vendas);
    return vendas;
  } catch (erro) {
    const salvas = await listarVendasSalvas(banco);
    if (salvas.length) return salvas;
    throw erro;
  }
}

export async function obterVenda(banco, id) {
  try {
    const venda = await requisicaoApi(`/api/vendas/${id}`);
    await salvarVendaLocal(banco, venda);
    return venda;
  } catch (erro) {
    const salva = await obterVendaSalva(banco, id);
    if (salva) return salva;
    throw erro;
  }
}

export async function criarVenda(banco, dados) {
  const vendaValidada = validarVenda(dados);
  const produtos = await listarProdutosSalvos(banco);
  for (const item of vendaValidada.itens) {
    const produto = produtos.find((registro) => Number(registro.id) === item.produto_id);
    if (produto && item.quantidade > Number(produto.quantidade_estoque)) {
      throw new Error(`Estoque insuficiente para ${produto.nome}.`);
    }
  }
  const venda = await requisicaoApi('/api/vendas', { method: 'POST', body: vendaValidada });
  await salvarVendaLocal(banco, venda);
  await sincronizarVendas(banco);
  return venda;
}

export async function listarContasReceber(banco) {
  try {
    const resultado = await requisicaoApi('/api/financeiro');
    await substituirContasReceberSalvas(banco, resultado.contas);
    return resultado;
  } catch (erro) {
    const contas = await listarContasReceberSalvas(banco);
    if (contas.length) return { contas, total_em_aberto: contas.reduce((total, conta) => total + Number(conta.saldo), 0) };
    throw erro;
  }
}

export async function registrarPagamento(banco, dados) {
  const pagamentoValidado = validarPagamento(dados);
  const contas = await listarContasReceberSalvas(banco);
  const saldoCliente = contas
    .filter((conta) => Number(conta.cliente_id) === pagamentoValidado.cliente_id)
    .reduce((total, conta) => total + Number(conta.saldo), 0);
  if (saldoCliente > 0 && pagamentoValidado.valor > saldoCliente + 0.0001) {
    throw new Error('O pagamento supera o saldo total em aberto do cliente.');
  }
  const pagamento = await requisicaoApi('/api/financeiro/pagamentos', { method: 'POST', body: pagamentoValidado });
  await salvarPagamentoLocal(banco, pagamento);
  await sincronizarContas(banco);
  await sincronizarPagamentos(banco);
  await sincronizarVendas(banco);
  return pagamento;
}

export async function listarPagamentos(banco) {
  try {
    const pagamentos = await requisicaoApi('/api/financeiro/pagamentos');
    for (const pagamento of pagamentos) await salvarPagamentoLocal(banco, pagamento);
    return pagamentos;
  } catch (erro) {
    const salvos = await listarPagamentosSalvos(banco);
    if (salvos.length) return salvos;
    throw erro;
  }
}

export async function listarRomaneios(banco) {
  return listarVendas(banco);
}

export async function obterRomaneio(banco, id) {
  return obterVenda(banco, id);
}

async function sincronizarContas(banco) {
  try {
    const resultado = await requisicaoApi('/api/financeiro');
    await substituirContasReceberSalvas(banco, resultado.contas);
  } catch {
    // A cópia local mantém os dados até a próxima sincronização com a API.
  }
}

async function sincronizarPagamentos(banco) {
  try {
    const pagamentos = await requisicaoApi('/api/financeiro/pagamentos');
    for (const pagamento of pagamentos) await salvarPagamentoLocal(banco, pagamento);
  } catch {
    // A cópia local mantém os dados até a próxima sincronização com a API.
  }
}

async function sincronizarVendas(banco) {
  try {
    const vendas = await requisicaoApi('/api/vendas');
    await substituirVendasSalvas(banco, vendas);
  } catch {
    // A cópia local mantém os dados até a próxima sincronização com a API.
  }
}
