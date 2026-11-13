import { supabase } from '../lib/supabase'

export interface UsuarioEquipe {
  id: string; auth_user_id: string; tenant_id: string; nome: string; email: string
  perfil: 'GERENTE' | 'VENDEDOR'; ativo: boolean; data_criacao: string; versao: number
}
export type AcaoEquipe = 'criar' | 'editar' | 'status' | 'excluir' | 'senha'
export async function listarEquipe(tenantId: string): Promise<UsuarioEquipe[]> {
  const rows: UsuarioEquipe[] = []
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from('usuario').select('id,auth_user_id,tenant_id,nome,email,perfil,ativo,data_criacao,versao').eq('tenant_id', tenantId).is('excluido_em', null).order('nome').order('id').range(offset, offset + 499)
    if (error) throw new Error('Não foi possível carregar a equipe. ' + error.message)
    rows.push(...data)
    if (data.length < 500) return rows
  }
}
export async function gerenciarEquipe(tenantId: string, acao: AcaoEquipe, id: string | undefined, dados: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('gerenciar-equipe', { body: { tenantId, acao, id, dados } })
  if (error) {
    let message = 'Não foi possível salvar. Verifique a conexão e tente novamente.'
    if (error.context instanceof Response) {
      try { message = (await error.context.json()).error || message } catch { /* Keep the safe message. */ }
    }
    throw new Error(message)
  }
  if (data.error) throw new Error(data.error)
  return data as { usuario: UsuarioEquipe; aviso?: string }
}
