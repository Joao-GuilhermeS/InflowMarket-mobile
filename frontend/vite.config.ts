import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { supabaseConfig } from './src/lib/supabase-config.ts'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // Vite embeds these values at build time. A successful deploy must be usable.
  if (command === 'build') supabaseConfig(loadEnv(mode, process.cwd(), 'VITE_'))
  return { plugins: [react(), tailwindcss()] }
})
