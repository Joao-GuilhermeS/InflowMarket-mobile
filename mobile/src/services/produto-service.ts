import { requisicaoApi } from '@/services/api';

export type Produto = {
  id: string;
  nome: string;
  descricao: string | null;
  unidade: string;
  quantidade_estoque: number;
  ativo: boolean;
};

export type DadosProduto = {
  nome: string;
  descricao: string | null;
  unidade: string;
};

export function listarProdutos(token: string) {
  return requisicaoApi<Produto[]>('/api/produtos', token);
}

export function criarProduto(token: string, produto: DadosProduto) {
  return requisicaoApi<Produto>('/api/produtos', token, { method: 'POST', body: produto });
}

export function atualizarProduto(token: string, id: string, produto: DadosProduto) {
  return requisicaoApi<Produto>(`/api/produtos/${id}`, token, { method: 'PATCH', body: produto });
}

export function excluirProduto(token: string, id: string) {
  return requisicaoApi<{ id: string; removido: boolean }>(`/api/produtos/${id}`, token, { method: 'DELETE' });
}
