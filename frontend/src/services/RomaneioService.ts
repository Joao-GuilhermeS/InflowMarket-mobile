import { supabase } from '../lib/supabase'
import type { DetalhesRegistro, OperacaoRomaneio, RegistroRomaneio, TipoRegistro } from '../features/romaneio/model'

export async function carregarOperacao(vendaId: string): Promise<OperacaoRomaneio> {
  const registros: RegistroRomaneio[] = []
  const devolvidos: Record<string, number> = {}
  for (let inicio = 0; ; inicio += 500) {
    const { data, error } = await supabase.from('romaneio_evento').select('id,tipo,data,detalhes,usuario:usuario_id(nome)').eq('venda_id', vendaId).order('data').order('id').range(inicio, inicio + 499)
    if (error) throw new Error(['PGRST205','42P01'].includes(error.code) ? 'O histórico operacional ainda não foi instalado. Aplique a migração romaneio_operacional.' : error.message)
    registros.push(...data as unknown as RegistroRomaneio[])
    if (data.length < 500) break
  }
  for (let inicio = 0; ; inicio += 500) {
    const { data, error } = await supabase.from('item_devolucao').select('id,item_venda_id,quantidade,devolucao!inner(venda_id,status)').eq('devolucao.venda_id', vendaId).eq('devolucao.status', 'REGISTRADA').order('id').range(inicio, inicio + 499)
    if (error) throw new Error(error.message)
    for (const item of data) devolvidos[item.item_venda_id] = (devolvidos[item.item_venda_id] ?? 0) + Number(item.quantidade)
    if (data.length < 500) break
  }
  return { registros, devolvidos }
}
export async function registrarOperacao(vendaId: string, tipo: TipoRegistro, data: string, detalhes: DetalhesRegistro, chave: string) {
  const { error } = await supabase.rpc('registrar_romaneio_evento', { p_venda_id: vendaId, p_tipo: tipo, p_data: data, p_detalhes: detalhes, p_chave: chave })
  if (error) throw new Error(error.code === 'PGRST202' ? 'Aplique a migração romaneio_operacional antes de registrar operações.' : error.message)
}
