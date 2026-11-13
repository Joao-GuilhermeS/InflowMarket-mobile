import { createClient } from 'npm:@supabase/supabase-js@2.115.0'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return reply(405, { error: 'Método não permitido.' })
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } })
  try {
    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
    if (!token) return reply(401, { error: 'Entre novamente no sistema.' })
    const { data: auth, error: authError } = await admin.auth.getUser(token)
    if (authError || !auth.user) return reply(401, { error: 'Sessão inválida.' })
    const text = await req.text()
    if (text.length > 10000) return reply(400, { error: 'Requisição muito grande.' })
    const body = JSON.parse(text)
    const { data: actor } = await admin.from('usuario').select('id,tenant_id,perfil,ativo,excluido_em').eq('auth_user_id', auth.user.id).single()
    if (!actor?.ativo || actor.excluido_em || !['GERENTE', 'DESENVOLVEDOR'].includes(actor.perfil)) return reply(403, { error: 'Apenas gerentes ativos podem gerenciar a equipe.' })
    const tenant = actor.perfil === 'GERENTE' ? actor.tenant_id : body.tenantId
    if (!tenant || (body.tenantId && body.tenantId !== tenant)) return reply(403, { error: 'Loja não autorizada.' })
    const action = body.acao
    if (!['criar','editar','status','excluir','senha'].includes(action)) return reply(400, { error: 'Ação inválida.' })
    const dados = body.dados ?? {}
    const rpc = (acao: string, values: Record<string, unknown>) => admin.rpc('gerenciar_equipe_tenant', { p_actor: auth.user.id, p_tenant: tenant, p_acao: acao, p_id: body.id ?? null, p_dados: values })
    if (action === 'criar') {
      if (typeof dados.senha !== 'string' || dados.senha.length < 8 || dados.senha.length > 128) return reply(400, { error: 'A senha deve ter de 8 a 128 caracteres.' })
      if (!['GERENTE','VENDEDOR'].includes(dados.perfil) || typeof dados.nome !== 'string' || dados.nome.trim().length < 2 || dados.nome.length > 150 || typeof dados.email !== 'string' || dados.email.length > 150) return reply(400, { error: 'Revise nome, e-mail e perfil.' })
      const email = dados.email.trim().toLowerCase()
      const { data: created, error } = await admin.auth.admin.createUser({ email, password: dados.senha, email_confirm: true })
      if (error || !created.user) return reply(400, { error: error?.code === 'email_exists' || error?.code === 'email_address_not_authorized' ? 'Não foi possível cadastrar este e-mail. Verifique se já existe uma conta.' : 'Não foi possível criar a conta. Revise o e-mail e a política de senha.' })
      const result = await rpc('criar', { nome: dados.nome, email, perfil: dados.perfil, auth_user_id: created.user.id })
      if (result.error) {
        const cleanup = await admin.auth.admin.deleteUser(created.user.id)
        if (cleanup.error) console.error('Falha na compensação de cadastro:', created.user.id)
        return reply(400, { error: result.error.message })
      }
      return reply(200, { usuario: result.data })
    }
    const checked = await rpc('validar', {})
    if (checked.error) return reply(403, { error: checked.error.message })
    const target = checked.data
    if (target.versao !== dados.versao) return reply(409, { error: 'Conta alterada por outro operador. Atualize a lista.' })
    if (action === 'senha') {
      if (!target.ativo || typeof dados.senha !== 'string' || dados.senha.length < 8 || dados.senha.length > 128) return reply(400, { error: 'A conta precisa estar ativa. Use uma senha de 8 a 128 caracteres.' })
      // Recheck the actor and version under the tenant lock before the Auth write.
      const authorized = await rpc('senha', { versao: dados.versao })
      if (authorized.error) return reply(409, { error: authorized.error.message })
      const { error } = await admin.auth.admin.updateUserById(target.auth_user_id, { password: dados.senha })
      if (error) return reply(400, { error: 'A senha não foi alterada. Revise a política de senha e atualize a lista antes de tentar novamente.' })
      return reply(200, { usuario: authorized.data })
    }
    const result = await rpc(action, action === 'editar' ? { nome: dados.nome, perfil: dados.perfil, versao: dados.versao } : { ativo: dados.ativo, versao: dados.versao })
    if (result.error) return reply(400, { error: result.error.message })
    let aviso: string | undefined
    if (action === 'status' || action === 'excluir') {
      const { error } = await admin.auth.admin.updateUserById(target.auth_user_id, { ban_duration: result.data.ativo ? 'none' : '876000h' })
      if (error) aviso = 'Acesso aos dados atualizado. A sincronização do bloqueio de login precisa ser repetida.'
    }
    return reply(200, { usuario: result.data, aviso })
  } catch {
    return reply(400, { error: 'Não foi possível processar a solicitação.' })
  }
})
