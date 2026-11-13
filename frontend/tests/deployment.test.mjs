import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { supabaseConfig } from '../src/lib/supabase-config.ts'

test('configuração aceita as chaves públicas padrão e o nome legado', () => {
  for (const name of ['VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_ANON_KEY', 'VITE_SUPABASE_KEY']) {
    assert.deepEqual(supabaseConfig({ VITE_SUPABASE_URL: ' https://example.supabase.co ', [name]: ' public-test-key ' }), { url: 'https://example.supabase.co', key: 'public-test-key' })
  }
  assert.equal(supabaseConfig({ VITE_SUPABASE_URL: 'https://example.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: '', VITE_SUPABASE_KEY: 'legacy' }).key, 'legacy')
})

test('configuração rejeita ausência de valores e URL inválida sem expor a chave', () => {
  assert.throws(() => supabaseConfig({}), /Configure VITE_SUPABASE_URL/)
  assert.throws(() => supabaseConfig({ VITE_SUPABASE_URL: 'not-a-url', VITE_SUPABASE_KEY: 'never-print-this' }), /URL HTTP\(S\) válida/)
})

test('build falha antes de publicar se as variáveis do Supabase estiverem ausentes', () => {
  const result = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8',
    env: { ...process.env, VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '', VITE_SUPABASE_ANON_KEY: '', VITE_SUPABASE_KEY: '' },
  })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /Configure VITE_SUPABASE_URL/)
})
