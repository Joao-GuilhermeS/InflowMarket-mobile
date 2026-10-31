import { moeda, prazo } from './model'
import type { VendaFinanceira } from './model'
export function StatusPrazo({ vendas }: { vendas: VendaFinanceira[] }) {
  const status = prazo(vendas)
  return <span className={`fin-badge fin-badge-${status.tipo}`}>{status.texto}</span>
}
export function ResumoCards({ cards }: { cards: { titulo: string; valor: number; quantidade?: boolean; detalhe: string }[] }) {
  return <div className="fin-kpis">{cards.map(c => <article className="fin-kpi" key={c.titulo}><span>{c.titulo}</span><strong>{c.quantidade ? c.valor : moeda(c.valor)}</strong><small>{c.detalhe}</small></article>)}</div>
}
export function Vazio({ texto = 'Nenhum registro encontrado para estes filtros.' }: { texto?: string }) {
  return <p className="fin-empty" role="status">{texto}</p>
}
