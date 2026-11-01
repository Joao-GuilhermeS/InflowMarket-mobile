import type { RomaneioVenda } from '../../services/VendaService'
export type TipoRegistro = 'SAIDA' | 'ENTREGA' | 'DEVOLUCAO' | 'OBSERVACAO'
export interface DetalhesRegistro {
  entregador?: string
  responsavel?: string
  observacao?: string
  estorno_confirmado?: boolean
  itens?: { item_id: string; quantidade: number }[]
}
export interface RegistroRomaneio { id: string; tipo: TipoRegistro; data: string; detalhes: DetalhesRegistro; usuario?: { nome: string } | null }
export interface OperacaoRomaneio { registros: RegistroRomaneio[]; devolvidos: Record<string, number> }
export const rotulosRegistro: Record<TipoRegistro, string> = { SAIDA: 'Saída para entrega', ENTREGA: 'Entrega registrada', DEVOLUCAO: 'Devolução registrada', OBSERVACAO: 'Observação' }
export const quantidade = (v: number) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 }).format(v)
export function resumoOperacao(venda: RomaneioVenda, operacao: OperacaoRomaneio) {
  const itens = venda.itens.map(item => {
    const entregue = operacao.registros.filter(r => r.tipo === 'ENTREGA').reduce((s, r) => s + (r.detalhes.itens?.filter(i => i.item_id === item.id).reduce((a, i) => a + Number(i.quantidade), 0) ?? 0), 0)
    const devolvido = operacao.devolvidos[item.id] ?? 0
    return { ...item, entregue: Math.round(entregue * 1000) / 1000, devolvido, pendente: Math.max(0, Math.round((item.quantidade - entregue) * 1000) / 1000), disponivelDevolucao: Math.max(0, Math.round((item.quantidade - devolvido) * 1000) / 1000) }
  })
  const total = itens.reduce((s, i) => s + i.quantidade, 0)
  const entregue = itens.reduce((s, i) => s + i.entregue, 0)
  const devolvido = itens.reduce((s, i) => s + i.devolvido, 0)
  const saida = [...operacao.registros].reverse().find(r => r.tipo === 'SAIDA')
  const status = venda.status === 'CANCELADA' ? 'Cancelado' : total > 0 && devolvido >= total ? 'Devolvido' : total > 0 && entregue >= total ? 'Concluído' : entregue > 0 ? 'Entregue parcial' : saida ? 'Em trânsito' : 'Pendente'
  return { itens, total, entregue, devolvido, saida, status, progresso: total ? Math.min(100, Math.round(entregue / total * 100)) : 0 }
}
export function codigoRomaneio(venda: RomaneioVenda) {
  const ano = new Intl.DateTimeFormat('pt-BR', { year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date(venda.dataVenda))
  return `ROM-${ano}-${String(venda.numeroRomaneio).padStart(4, '0')}`
}
