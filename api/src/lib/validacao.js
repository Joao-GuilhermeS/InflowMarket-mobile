export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function validarTexto(valor, campo, obrigatorio = true, maximo = 150) {
  if (valor === undefined || valor === null || valor === '') {
    if (!obrigatorio) return null;
    throw new ApiError(400, 'CAMPO_OBRIGATORIO', `${campo} é obrigatório.`);
  }
  if (typeof valor !== 'string' || valor.trim().length > maximo) {
    throw new ApiError(400, 'CAMPO_INVALIDO', `${campo} deve ser um texto de até ${maximo} caracteres.`);
  }
  return valor.trim() || null;
}

export function validarId(valor, campo = 'id') {
  const id = Number(valor);
  if (!Number.isInteger(id) || id < 1) throw new ApiError(400, 'ID_INVALIDO', `${campo} deve ser um número positivo.`);
  return id;
}
