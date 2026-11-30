import { Router } from 'express'
import { requireAuth } from '../middleware/require-auth.js'
import { ApiError } from '../middleware/errors.js'
import { getTenantId, requireManager, requireText, requireUuid } from '../lib/validation.js'

function createCatalogRouter({ table, fields, requiredFields }) {
  const router = Router()
  router.use(requireAuth)

  router.get('/', async (req, res) => {
    let query = req.supabase.from(table).select('*').order('nome')
    if (req.profile.tenant_id) query = query.eq('tenant_id', req.profile.tenant_id)

    const { data, error } = await query
    if (error) throw error
    return res.status(200).json({ data: data ?? [] })
  })

  router.get('/:id', async (req, res) => {
    const id = requireUuid(req.params.id)
    let query = req.supabase.from(table).select('*').eq('id', id)
    if (req.profile.tenant_id) query = query.eq('tenant_id', req.profile.tenant_id)

    const { data, error } = await query.maybeSingle()
    if (error) throw error
    if (!data) throw new ApiError(404, 'RECORD_NOT_FOUND', 'Registro não encontrado.')
    return res.status(200).json({ data })
  })

  router.post('/', async (req, res) => {
    requireManager(req.profile)
    const record = readFields(req.body, fields, requiredFields)
    record.tenant_id = getTenantId(req.profile, req.body?.tenant_id)

    const { data, error } = await req.supabase.from(table).insert(record).select('*').single()
    if (error) throw error
    return res.status(201).json({ data })
  })

  router.put('/:id', async (req, res) => {
    requireManager(req.profile)
    const id = requireUuid(req.params.id)
    const record = readFields(req.body, fields, requiredFields)
    let query = req.supabase.from(table).update(record).eq('id', id)
    if (req.profile.tenant_id) query = query.eq('tenant_id', req.profile.tenant_id)

    const { data, error } = await query.select('*').maybeSingle()
    if (error) throw error
    if (!data) throw new ApiError(404, 'RECORD_NOT_FOUND', 'Registro não encontrado.')
    return res.status(200).json({ data })
  })

  router.patch('/:id', async (req, res) => {
    requireManager(req.profile)
    const id = requireUuid(req.params.id)
    const record = readFields(req.body, fields, [], true, requiredFields)
    let query = req.supabase.from(table).update(record).eq('id', id)
    if (req.profile.tenant_id) query = query.eq('tenant_id', req.profile.tenant_id)

    const { data, error } = await query.select('*').maybeSingle()
    if (error) throw error
    if (!data) throw new ApiError(404, 'RECORD_NOT_FOUND', 'Registro não encontrado.')
    return res.status(200).json({ data })
  })

  router.delete('/:id', async (req, res) => {
    requireManager(req.profile)
    const id = requireUuid(req.params.id)
    let query = req.supabase.from(table).delete().eq('id', id)
    if (req.profile.tenant_id) query = query.eq('tenant_id', req.profile.tenant_id)

    const { data, error } = await query.select('id').maybeSingle()
    if (error) throw error
    if (!data) throw new ApiError(404, 'RECORD_NOT_FOUND', 'Registro não encontrado.')
    return res.status(200).json({ data: { id: data.id, removido: true } })
  })

  return router
}

function readFields(body, fields, requiredFields, partial = false, nonEmptyFields = []) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'INVALID_BODY', 'Envie um objeto JSON no corpo da requisição.')
  }

  if (partial && Object.keys(body).some((field) => !Object.hasOwn(fields, field))) {
    throw new ApiError(400, 'INVALID_FIELD', 'A atualização contém campos não permitidos.')
  }

  const record = {}
  for (const field of requiredFields) record[field] = requireText(body[field], field, fields[field])
  for (const field of nonEmptyFields) {
    if (body[field] !== undefined) record[field] = requireText(body[field], field, fields[field])
  }
  for (const [field, maxLength] of Object.entries(fields)) {
    if (requiredFields.includes(field) || nonEmptyFields.includes(field)) continue
    if (body[field] !== undefined) {
      if (field === 'ativo') {
        if (typeof body[field] !== 'boolean') {
          throw new ApiError(400, 'INVALID_FIELD', 'ativo deve ser verdadeiro ou falso.')
        }
        record[field] = body[field]
      } else if (field === 'email') {
        const email = body[field] === '' ? null : body[field]
        if (email !== null && (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email))) {
          throw new ApiError(400, 'INVALID_FIELD', 'email deve ser válido.')
        }
        record[field] = email
      } else {
        if (body[field] !== null && typeof body[field] !== 'string') {
          throw new ApiError(400, 'INVALID_FIELD', `${field} deve ser um texto.`)
        }
        if (typeof body[field] === 'string' && body[field].length > maxLength) {
          throw new ApiError(400, 'INVALID_FIELD', `${field} deve ter até ${maxLength} caracteres.`)
        }
        record[field] = body[field]
      }
    } else if (!partial && field !== 'ativo') {
      record[field] = null
    }
  }
  if (partial && Object.keys(record).length === 0) {
    throw new ApiError(400, 'EMPTY_UPDATE', 'Informe ao menos um campo para atualizar.')
  }
  return record
}

export const produtosRouter = createCatalogRouter({
  table: 'produto',
  fields: { nome: 150, descricao: 2000, unidade: 30, ativo: 1 },
  requiredFields: ['nome', 'unidade'],
})

export const fornecedoresRouter = createCatalogRouter({
  table: 'fornecedor',
  fields: { nome: 150, documento: 30, telefone: 30, email: 150, endereco: 2000, ativo: 1 },
  requiredFields: ['nome'],
})
