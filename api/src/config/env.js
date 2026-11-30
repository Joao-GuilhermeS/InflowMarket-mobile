import 'dotenv/config'

const requiredVariables = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']
const missingVariables = requiredVariables.filter((name) => !process.env[name])

if (missingVariables.length > 0) {
  throw new Error(`Variáveis obrigatórias ausentes: ${missingVariables.join(', ')}`)
}

export const env = {
  port: Number(process.env.PORT || 3000),
  supabaseUrl: process.env.SUPABASE_URL,
  supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY,
}
