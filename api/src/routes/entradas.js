import { Router } from 'express'
import { requireAuth } from '../middleware/require-auth.js'
import { ApiError } from '../middleware/errors.js'
import { getTenantId, requireManager, requireNumber, requireText, requireUuid } from '../lib/validation.js'

export const entradasRouter = Router()
entradasRouter.use(requireAuth)

entradasRouter.get('/', async (req, res) => {
  let query = req.supabase.from('entrada_mercadoria').select('*').order('data', { ascending: false })
  if (req.profile.tenant_id) query = query.eq('tenant_id', req.profile.tenant_id)

  const { data, error } = await query
  if (error) throw error
  return res.status(200).json({ data: data ?? [] })
})

entradasRouter.get('/:id', async (req, res) => {
  const id = requireUuid(req.params.id)
  let entryQuery = req.supabase.from('entrada_mercadoria').select('*').eq('id', id)
  if (req.profile.tenant_id) entryQuery = entryQuery.eq('tenant_id', req.profile.tenant_id)

  const { data: entry, error: entryError } = await entryQuery.maybeSingle()
  if (entryError) throw entryError
  if (!entry) throw new ApiError(404, 'ENTRY_NOT_FOUND', 'Entrada não encontrada.')

  const [supplierResult, itemsResult] = await Promise.all([
    req.supabase.from('fornecedor').select('id, nome').eq('id', entry.fornecedor_id).maybeSingle(),
    req.supabase
      .from('item_entrada')
      .select('id, produto_id, quantidade, custo_unitario, valor_total')
      .eq('entrada_id', id)
      .order('id'),
  ])
  if (supplierResult.error) throw supplierResult.error
  if (itemsResult.error) throw itemsResult.error

  const items = itemsResult.data ?? []
  const productIds = [...new Set(items.map((item) => item.produto_id))]
  let products = []
  if (productIds.length > 0) {
    const { data, error } = await req.supabase
      .from('produto')
      .select('id, nome, unidade')
      .in('id', productIds)
    if (error) throw error
    products = data ?? []
  }

  const productsById = new Map(products.map((product) => [product.id, product]))
  return res.status(200).json({
    data: {
      ...entry,
      fornecedor: supplierResult.data,
      itens: items.map((item) => ({ ...item, produto: productsById.get(item.produto_id) ?? null })),
    },
  })
})

entradasRouter.post('/', async (req, res) => {
  const tenantId = getTenantId(req.profile, req.body?.tenant_id)
  const fornecedorId = requireUuid(req.body?.fornecedor_id, 'fornecedor_id')
  const observacao = req.body?.observacao === undefined
    ? null
    : requireText(req.body.observacao, 'observacao', 2000)

  const { data: supplier, error: supplierError } = await req.supabase
    .from('fornecedor')
    .select('id')
    .eq('id', fornecedorId)
    .eq('tenant_id', tenantId)
    .maybeSingle()
  if (supplierError) throw supplierError
  if (!supplier) throw new ApiError(400, 'INVALID_SUPPLIER', 'Fornecedor não encontrado nesta loja.')

  const { data, error } = await req.supabase
    .from('entrada_mercadoria')
    .insert({
      tenant_id: tenantId,
      fornecedor_id: fornecedorId,
      usuario_id: req.profile.id,
      observacao,
      status: 'ABERTA',
    })
    .select('*')
    .single()
  if (error) throw error
  return res.status(201).json({ data })
})

entradasRouter.post('/:id/itens', async (req, res) => {
  const id = requireUuid(req.params.id)
  const produtoId = requireUuid(req.body?.produto_id, 'produto_id')
  const quantidade = requireNumber(req.body?.quantidade, 'quantidade', { min: Number.EPSILON })
  const custoUnitario = requireNumber(req.body?.custo_unitario, 'custo_unitario', { min: 0 })

  const { data: entry, error: entryError } = await req.supabase
    .from('entrada_mercadoria')
    .select('id, tenant_id, status')
    .eq('id', id)
    .maybeSingle()
  if (entryError) throw entryError
  if (!entry) throw new ApiError(404, 'ENTRY_NOT_FOUND', 'Entrada não encontrada.')
  if (entry.status !== 'ABERTA') {
    throw new ApiError(409, 'ENTRY_NOT_OPEN', 'Só é possível alterar uma entrada aberta.')
  }

  const { data: product, error: productError } = await req.supabase
    .from('produto')
    .select('id')
    .eq('id', produtoId)
    .eq('tenant_id', entry.tenant_id)
    .maybeSingle()
  if (productError) throw productError
  if (!product) throw new ApiError(400, 'INVALID_PRODUCT', 'Produto não encontrado nesta loja.')

  const valorTotal = Number((quantidade * custoUnitario).toFixed(2))
  const { data, error } = await req.supabase
    .from('item_entrada')
    .insert({
      entrada_id: id,
      produto_id: produtoId,
      quantidade,
      custo_unitario: custoUnitario,
      valor_total: valorTotal,
    })
    .select('*')
    .single()
  if (error) throw error
  return res.status(201).json({ data })
})

entradasRouter.put('/:id', async (req, res) => {
  requireManager(req.profile)
  const id = requireUuid(req.params.id)
  const fornecedorId = requireUuid(req.body?.fornecedor_id, 'fornecedor_id')
  const observacao = req.body?.observacao === undefined || req.body.observacao === null
    ? null
    : requireText(req.body.observacao, 'observacao', 2000)

  const { data: entry, error: entryError } = await req.supabase
    .from('entrada_mercadoria')
    .select('id, tenant_id, status')
    .eq('id', id)
    .maybeSingle()
  if (entryError) throw entryError
  if (!entry) throw new ApiError(404, 'ENTRY_NOT_FOUND', 'Entrada não encontrada.')
  if (entry.status !== 'ABERTA') {
    throw new ApiError(409, 'ENTRY_NOT_OPEN', 'Só é possível alterar uma entrada aberta.')
  }

  const { data: supplier, error: supplierError } = await req.supabase
    .from('fornecedor')
    .select('id')
    .eq('id', fornecedorId)
    .eq('tenant_id', entry.tenant_id)
    .maybeSingle()
  if (supplierError) throw supplierError
  if (!supplier) throw new ApiError(400, 'INVALID_SUPPLIER', 'Fornecedor não encontrado nesta loja.')

  const { data, error } = await req.supabase
    .from('entrada_mercadoria')
    .update({ fornecedor_id: fornecedorId, observacao })
    .eq('id', id)
    .eq('status', 'ABERTA')
    .select('*')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new ApiError(404, 'ENTRY_NOT_FOUND', 'Entrada não encontrada.')
  return res.status(200).json({ data })
})

entradasRouter.delete('/:id', async (req, res) => {
  requireManager(req.profile)
  const id = requireUuid(req.params.id)
  const { data: entry, error: entryError } = await req.supabase
    .from('entrada_mercadoria')
    .select('id, status')
    .eq('id', id)
    .maybeSingle()
  if (entryError) throw entryError
  if (!entry) throw new ApiError(404, 'ENTRY_NOT_FOUND', 'Entrada não encontrada.')
  if (entry.status !== 'ABERTA') {
    throw new ApiError(409, 'ENTRY_NOT_OPEN', 'Somente entradas abertas podem ser excluídas.')
  }

  const { data, error } = await req.supabase
    .from('entrada_mercadoria')
    .delete()
    .eq('id', id)
    .eq('status', 'ABERTA')
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new ApiError(404, 'ENTRY_NOT_FOUND', 'Entrada não encontrada.')
  return res.status(200).json({ data: { id: data.id, removida: true } })
})

entradasRouter.post('/:id/finalizar', async (req, res) => {
  const id = requireUuid(req.params.id)
  const { data, error } = await req.supabase.rpc('finalizar_entrada_mercadoria', {
    p_entrada_id: id,
  })
  if (error) {
    if (error.code === 'P0001') {
      throw new ApiError(422, 'ENTRY_CANNOT_BE_FINALIZED', 'Confira o fornecedor, os produtos e os itens da entrada.')
    }
    throw error
  }
  return res.status(200).json({ data: { id: data, status: 'FINALIZADA' } })
})
