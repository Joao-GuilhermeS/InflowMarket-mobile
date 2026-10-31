import type { Evento } from './model'
import { dataHora, moeda } from './model'
const colunas = ['Data/hora', 'Evento', 'Pedido', 'Forma', 'Movimentação', 'Saldo progressivo']
const linha = (e: Evento) => [dataHora(e.data), e.descricao, e.pedido, e.forma, moeda(e.valor), moeda(e.saldo)]
export function exportarCSV(eventos: Evento[]) {
  const escapar = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? "'" : '') + v.replaceAll('"', '""')}"`
  const csv = '\uFEFF' + [colunas, ...eventos.map(linha)].map(l => l.map(escapar).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a'); a.href = url; a.download = 'inflow-extrato.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function imprimirExtrato(titulo: string, periodo: string, eventos: Evento[]) {
  const janela = window.open('', '_blank', 'width=1000,height=750')
  if (!janela) throw new Error('Permita pop-ups para imprimir o extrato.')
  // All customer content is inserted as text, never interpolated as HTML.
  const doc = janela.document
  doc.title = titulo
  const estilo = doc.createElement('style'); estilo.textContent = 'body{font:14px Arial;color:#0f172a;padding:28px}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:10px;border-bottom:1px solid #e2e8f0}h1{font-size:24px}@page{size:A4 landscape;margin:12mm}'
  doc.head.append(estilo)
  const h = doc.createElement('h1'); h.textContent = titulo
  const p = doc.createElement('p'); p.textContent = `${periodo} • Emitido em ${dataHora(new Date().toISOString())}`
  doc.body.append(h, p)
  const tabela = doc.createElement('table')
  for (const [i, valores] of [colunas, ...eventos.map(linha)].entries()) {
    const tr = doc.createElement('tr'); for (const valor of valores) { const td = doc.createElement(i === 0 ? 'th' : 'td'); td.textContent = valor; tr.append(td) } tabela.append(tr)
  }
  doc.body.append(tabela)
  janela.focus(); janela.print()
}
