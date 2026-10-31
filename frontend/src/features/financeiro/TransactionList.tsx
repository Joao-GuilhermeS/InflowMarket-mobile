import type { Evento } from './model'
import { dataHora, moeda } from './model'
import { Vazio } from './shared'
export function TransactionList({ eventos, onComprovante }: { eventos: Evento[]; onComprovante: (id: string) => void }) {
  if (!eventos.length) return <Vazio />
  return <div className="fin-transactions">{[...eventos].reverse().map(e => <article className="fin-event" key={e.id}>
    <span aria-hidden="true" className={`fin-event-marker ${e.valor < 0 ? 'fin-credit' : ''}`}>{e.valor < 0 ? '−' : '+'}</span>
    <div><strong>{e.descricao}</strong><p>{dataHora(e.data)} • {e.pedido}</p><small>{e.forma}</small>{e.pagamentoId && <button className="fin-text-button" onClick={() => onComprovante(e.pagamentoId!)}>Baixar comprovante</button>}</div>
    <div className="fin-event-value"><strong className={e.valor < 0 ? 'fin-credit' : ''}>{moeda(e.valor)}</strong><small>Saldo: {moeda(e.saldo)}</small></div>
  </article>)}</div>
}
