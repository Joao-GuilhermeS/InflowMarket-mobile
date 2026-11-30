import { createClient } from '@supabase/supabase-js'
import { env } from '../config/env.js'

export async function requireAuth(req, res, next) {
  const authorization = req.get('authorization')
  const match = authorization?.match(/^Bearer\s+(.+)$/i)

  if (!match) {
    return res.status(401).json({
      error: { code: 'AUTH_REQUIRED', message: 'Envie um token Bearer válido.' },
    })
  }

  const token = match[1]
  const supabase = createClient(env.supabaseUrl, env.supabasePublishableKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
  })

  const { data: authData, error: authError } = await supabase.auth.getUser(token)

  if (authError || !authData.user) {
    return res.status(401).json({
      error: { code: 'INVALID_TOKEN', message: 'Sessão inválida ou expirada.' },
    })
  }

  const { data: profile, error: profileError } = await supabase
    .from('usuario')
    .select('id, tenant_id, perfil, ativo')
    .eq('auth_user_id', authData.user.id)
    .maybeSingle()

  if (profileError) return next(profileError)

  if (!profile || !profile.ativo) {
    return res.status(403).json({
      error: { code: 'PROFILE_UNAVAILABLE', message: 'Usuário sem perfil ativo no InflowMarket.' },
    })
  }

  req.supabase = supabase
  req.authUser = authData.user
  req.profile = profile
  return next()
}
