export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

export async function requisicaoApi<T>(
  caminho: string,
  token: string,
  opcoes: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown } = {},
): Promise<T> {
  if (!apiUrl) throw new Error('Configure EXPO_PUBLIC_API_URL no arquivo mobile/.env.');

  let resposta: Response;
  try {
    resposta = await fetch(`${apiUrl}${caminho}`, {
      method: opcoes.method ?? 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(opcoes.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(opcoes.body === undefined ? {} : { body: JSON.stringify(opcoes.body) }),
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Confira a URL e se o servidor está ativo.');
  }

  const resultado = await resposta.json().catch(() => null) as {
    data?: T;
    error?: { code?: string; message?: string };
  } | null;

  if (!resposta.ok) {
    throw new ApiError(
      resultado?.error?.message ?? 'A API não conseguiu concluir a operação.',
      resposta.status,
      resultado?.error?.code ?? 'API_ERROR',
    );
  }
  if (!resultado || !('data' in resultado)) throw new Error('A API retornou uma resposta inválida.');
  return resultado.data as T;
}
