import { ApiError } from '../middleware/errors.js'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function requireUuid(value, field = 'id') {
  if (typeof value !== 'string' || !uuidPattern.test(value)) {
    throw new ApiError(400, 'INVALID_ID', `${field} deve ser um UUID válido.`)
  }
  return value
}

export function requireText(value, field, maxLength) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ApiError(400, 'INVALID_FIELD', `${field} é obrigatório.`)
  }
  if (value.trim().length > maxLength) {
    throw new ApiError(400, 'INVALID_FIELD', `${field} deve ter até ${maxLength} caracteres.`)
  }
  return value.trim()
}

export function optionalText(value, field, maxLength) {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || value.trim().length > maxLength) {
    throw new ApiError(400, 'INVALID_FIELD', `${field} deve ser um texto de até ${maxLength} caracteres.`)
  }
  return value.trim() || null
}

export function requireNumber(value, field, { min = -Infinity, max = Infinity } = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new ApiError(400, 'INVALID_FIELD', `${field} deve ser um número entre ${min} e ${max}.`)
  }
  return value
}

export function requireManager(profile) {
  if (!['GERENTE', 'DESENVOLVEDOR'].includes(profile.perfil)) {
    throw new ApiError(403, 'FORBIDDEN', 'Somente gerente pode alterar este cadastro.')
  }
}

export function getTenantId(profile, requestedTenantId) {
  const tenantId = profile.tenant_id || requestedTenantId
  if (!tenantId) {
    throw new ApiError(400, 'TENANT_REQUIRED', 'Informe a loja (tenant_id) para esta operação.')
  }
  return requireUuid(tenantId, 'tenant_id')
}
