export function supabaseConfig(env: Record<string, string | undefined>) {
  const url = env.VITE_SUPABASE_URL?.trim()
  const key = [env.VITE_SUPABASE_PUBLISHABLE_KEY, env.VITE_SUPABASE_ANON_KEY, env.VITE_SUPABASE_KEY].find(value => value?.trim())?.trim()
  if (!url || !key) {
    throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY (ou VITE_SUPABASE_ANON_KEY / VITE_SUPABASE_KEY) nas variáveis de ambiente e gere um novo build.')
  }
  let parsed: URL
  try { parsed = new URL(url) } catch { throw new Error('VITE_SUPABASE_URL deve ser uma URL HTTP(S) válida.') }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('VITE_SUPABASE_URL deve ser uma URL HTTP(S) válida.')
  return { url, key }
}
