export class ErroValidacao extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroValidacao';
  }
}

function texto(valor, campo, maximo, obrigatorio = true) {
  const resultado = typeof valor === 'string' ? valor.trim() : '';
  if (obrigatorio && !resultado) throw new ErroValidacao(`Informe ${campo}.`);
  if (resultado.length > maximo) throw new ErroValidacao(`${campo} deve ter até ${maximo} caracteres.`);
  return resultado || null;
}

function idPositivo(valor, campo) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id < 1) throw new ErroValidacao(`Selecione ${campo}.`);
  return id;
}

function numero(valor, campo, { minimo = 0, exclusivo = false } = {}) {
  const resultado = Number(valor);
  const invalido = !Number.isFinite(resultado) || (exclusivo ? resultado <= minimo : resultado < minimo);
  if (invalido) throw new ErroValidacao(`${campo} deve ser ${exclusivo ? 'maior que' : 'no mínimo'} ${minimo}.`);
  return resultado;
}

function emailOpcional(valor) {
  const email = texto(valor, 'o e-mail', 150, false);
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new ErroValidacao('Informe um e-mail válido.');
  return email;
}

export function validarProduto(dados) {
  if (dados.ativo !== undefined && typeof dados.ativo !== 'boolean') {
    throw new ErroValidacao('O estado do produto deve ser ativo ou inativo.');
  }
  return {
    ...dados,
    nome: texto(dados.nome, 'o nome do produto', 150),
    unidade: texto(dados.unidade, 'a unidade', 30),
    descricao: texto(dados.descricao, 'a descrição', 2000, false),
    ...(dados.quantidade_estoque === undefined ? {} : {
      quantidade_estoque: numero(dados.quantidade_estoque, 'O estoque'),
    }),
  };
}

export function validarFornecedor(dados) {
  return {
    ...dados,
    nome: texto(dados.nome, 'o nome do fornecedor', 150),
    telefone: texto(dados.telefone, 'o telefone', 30, false),
    email: emailOpcional(dados.email),
  };
}

export function validarCliente(dados) {
  return {
    ...dados,
    nome: texto(dados.nome, 'o nome do cliente', 150),
    telefone: texto(dados.telefone, 'o telefone', 30, false),
    email: emailOpcional(dados.email),
  };
}

export function validarUsuario(dados) {
  const perfil = dados.perfil ?? 'VENDEDOR';
  if (!['GERENTE', 'VENDEDOR'].includes(perfil)) throw new ErroValidacao('Escolha um perfil válido.');
  if (dados.ativo !== undefined && typeof dados.ativo !== 'boolean') {
    throw new ErroValidacao('O estado do integrante deve ser ativo ou inativo.');
  }
  return {
    ...dados,
    nome: texto(dados.nome, 'o nome do integrante', 150),
    email: emailOpcional(dados.email),
    perfil,
  };
}

export function validarEntrada(dados) {
  return {
    fornecedor_id: idPositivo(dados.fornecedor_id, 'um fornecedor'),
    produto_id: idPositivo(dados.produto_id, 'um produto'),
    quantidade: numero(dados.quantidade, 'A quantidade', { minimo: 0, exclusivo: true }),
  };
}

export function validarVenda(dados) {
  const formas = ['DINHEIRO', 'PIX', 'CARTAO', 'PRAZO'];
  if (!formas.includes(dados.forma_pagamento)) throw new ErroValidacao('Escolha uma forma de pagamento válida.');
  if (!Array.isArray(dados.itens) || dados.itens.length < 1 || dados.itens.length > 30) {
    throw new ErroValidacao('Adicione de 1 a 30 produtos à venda.');
  }

  const clienteId = dados.cliente_id == null ? null : idPositivo(dados.cliente_id, 'um cliente');
  const prazo = Number(dados.prazo_dias ?? 0);
  if (!Number.isInteger(prazo) || prazo < 0 || prazo > 90 || (dados.forma_pagamento === 'PRAZO' && prazo === 0)) {
    throw new ErroValidacao('O prazo deve estar entre 1 e 90 dias para uma venda a prazo.');
  }
  if (dados.forma_pagamento === 'PRAZO' && !clienteId) {
    throw new ErroValidacao('Selecione um cliente para uma venda a prazo.');
  }

  const itens = dados.itens.map((item) => ({
    produto_id: idPositivo(item.produto_id, 'um produto'),
    quantidade: numero(item.quantidade, 'A quantidade', { minimo: 0, exclusivo: true }),
    preco_unitario: numero(item.preco_unitario, 'O preço', { minimo: 0, exclusivo: true }),
  }));
  if (itens.reduce((total, item) => total + item.quantidade * item.preco_unitario, 0) <= 0) {
    throw new ErroValidacao('O total da venda deve ser maior que zero.');
  }
  return { ...dados, cliente_id: clienteId, prazo_dias: prazo, itens };
}

export function validarPagamento(dados) {
  if (!['DINHEIRO', 'PIX', 'CARTAO'].includes(dados.forma)) throw new ErroValidacao('Escolha dinheiro, PIX ou cartão.');
  return {
    ...dados,
    cliente_id: idPositivo(dados.cliente_id, 'um cliente'),
    valor: numero(dados.valor, 'O valor do pagamento', { minimo: 0, exclusivo: true }),
    observacao: texto(dados.observacao, 'a observação', 300, false),
  };
}

export function validarCobranca(dados) {
  return {
    ...dados,
    cliente_id: idPositivo(dados.cliente_id, 'um cliente'),
    venda_id: dados.venda_id == null ? null : idPositivo(dados.venda_id, 'uma venda'),
    responsavel: texto(dados.responsavel, 'o responsável pela cobrança', 120),
    observacao: texto(dados.observacao, 'a observação da cobrança', 500),
  };
}

export function validarDevolucao(dados) {
  return {
    ...dados,
    venda_id: idPositivo(dados.venda_id, 'uma venda'),
    item_venda_id: idPositivo(dados.item_venda_id, 'um item da venda'),
    quantidade: numero(dados.quantidade, 'A quantidade', { minimo: 0, exclusivo: true }),
    motivo: texto(dados.motivo, 'o motivo da devolução', 500),
    responsavel: texto(dados.responsavel ?? 'Aplicativo', 'o responsável', 120),
  };
}

export function validarAjusteEstoque(dados) {
  const variacao = Number(dados.variacao);
  if (!Number.isFinite(variacao) || variacao === 0) {
    throw new ErroValidacao('A variação do ajuste deve ser diferente de zero.');
  }
  return {
    ...dados,
    produto_id: idPositivo(dados.produto_id, 'um produto'),
    variacao,
    motivo: texto(dados.motivo, 'o motivo do ajuste', 300),
    responsavel: texto(dados.responsavel ?? 'Aplicativo', 'o responsável', 120),
  };
}
