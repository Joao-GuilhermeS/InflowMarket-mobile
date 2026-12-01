const apiUrl = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export async function requisicaoApi(caminho, opcoes = {}) {
  if (!apiUrl) throw new Error('Configure EXPO_PUBLIC_API_URL no arquivo mobile/.env.');

  let resposta;
  try {
    resposta = await fetch(`${apiUrl}${caminho}`, {
      method: opcoes.method || 'GET',
      headers: opcoes.body === undefined ? {} : { 'Content-Type': 'application/json' },
      ...(opcoes.body === undefined ? {} : { body: JSON.stringify(opcoes.body) }),
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Confira a URL e se o servidor está ativo.');
  }

  const resultado = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    throw new ApiError(
      resultado?.error?.message || 'A API não conseguiu concluir a operação.',
      resposta.status,
      resultado?.error?.code || 'API_ERROR',
    );
  }
  if (!resultado || !Object.hasOwn(resultado, 'data')) {
    throw new Error('A API retornou uma resposta inválida.');
  }
  return resultado.data;
}
