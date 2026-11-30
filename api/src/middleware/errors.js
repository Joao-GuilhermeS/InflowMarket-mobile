export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function notFound(req, res) {
  res.status(404).json({
    error: { code: 'ROUTE_NOT_FOUND', message: `Rota não encontrada: ${req.method} ${req.path}` },
  })
}

export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error)

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'O corpo da requisição contém JSON inválido.' },
    })
  }

  if (error instanceof ApiError) {
    return res.status(error.status).json({
      error: { code: error.code, message: error.message },
    })
  }

  const databaseErrors = {
    '23503': [409, 'RELATED_RECORD', 'O registro está relacionado a outros dados e não pode ser removido.'],
    '23505': [409, 'DUPLICATE_RECORD', 'Já existe um registro com esses dados.'],
    '42501': [403, 'FORBIDDEN', 'Seu perfil não permite esta operação.'],
    '22P02': [400, 'INVALID_VALUE', 'Um dos valores enviados é inválido.'],
    PGRST116: [404, 'RECORD_NOT_FOUND', 'Registro não encontrado.'],
  }
  const mapped = databaseErrors[error.code]

  if (mapped) {
    return res.status(mapped[0]).json({
      error: { code: mapped[1], message: mapped[2] },
    })
  }

  console.error('Falha na API:', error.message)

  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Não foi possível concluir a operação.' },
  })
}
