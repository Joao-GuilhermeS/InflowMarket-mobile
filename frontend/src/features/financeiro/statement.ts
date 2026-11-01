import { centavos, dia, noPeriodo, normalizar, somar } from './model.ts'
import type { Evento } from './model'

export type TipoTransacao = 'todas' | 'compras' | 'pagamentos' | 'ajustes'
export function categoriaEvento(evento: Evento) {
  if (evento.pagamentoId) return { tipo: 'pagamentos', rotulo: 'Pagamento' } as const
  if (evento.id.startsWith('d-')) return { tipo: 'ajustes', rotulo: 'Devolução / estorno' } as const
  return { tipo: 'compras', rotulo: 'Compra' } as const
}
export function resumoExtrato(eventos: Evento[], inicio: string, fim: string) {
  const ordenados = [...eventos].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime())
  const periodo = ordenados.filter(e => noPeriodo(e.data, inicio, fim))
  return {
    anterior: inicio ? ordenados.filter(e => dia(new Date(e.data)) < inicio).at(-1)?.saldo ?? 0 : 0,
    creditos: somar(periodo.filter(e => e.valor < 0).map(e => -e.valor)),
    debitos: somar(periodo.filter(e => e.valor > 0).map(e => e.valor)),
    final: ordenados.filter(e => !fim || dia(new Date(e.data)) <= fim).at(-1)?.saldo ?? 0,
  }
}
export function filtrarExtrato(eventos: Evento[], inicio: string, fim: string, tipo: TipoTransacao, busca: string) {
  if (inicio && fim && inicio > fim) return []
  const consulta = normalizar(busca.trim())
  return eventos.filter(e => noPeriodo(e.data, inicio, fim) &&
    (tipo === 'todas' || categoriaEvento(e).tipo === tipo) &&
    (!consulta || normalizar(`${e.descricao} ${e.pedido} ${e.forma} ${categoriaEvento(e).rotulo}`).includes(consulta)))
}
export function valorMovimentacao(evento: Evento) { return centavos(-evento.valor) / 100 }
