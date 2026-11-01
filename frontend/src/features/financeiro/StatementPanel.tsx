import { useMemo, useRef, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Download, Printer, Search, Wallet } from 'lucide-react'
import type { Evento } from './model'
import { dataCurta, dia, moeda } from './model'
import { filtrarExtrato, resumoExtrato } from './statement'
import type { TipoTransacao } from './statement'
import { TransactionList } from './TransactionList'
import { exportarCSV, imprimirExtrato } from './exports'

interface Props {
  cliente: string
  eventos: Evento[]
  inicio: string
  fim: string
  onPeriodo: (inicio: string, fim: string) => void
  onComprovante: (id: string) => void
}
export function StatementPanel({ cliente, eventos, inicio, fim, onPeriodo, onComprovante }: Props) {
  const [tipo, setTipo] = useState<TipoTransacao>('todas')
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState<'recente' | 'antiga'>('recente')
  const [erro, setErro] = useState('')
  const inicioRef = useRef<HTMLInputElement>(null)
  const valido = !inicio || !fim || inicio <= fim
  const resumo = useMemo(() => resumoExtrato(eventos, inicio, fim), [eventos, inicio, fim])
  const filtrados = useMemo(() => filtrarExtrato(eventos, inicio, fim, tipo, busca), [eventos, inicio, fim, tipo, busca])
  const periodo = `${inicio ? dataCurta(inicio) : 'Início do histórico'} a ${fim ? dataCurta(fim) : 'hoje'}`
  function atalho(v: string) {
    const hoje = dia()
    const d = new Date(`${hoje}T12:00:00-03:00`)
    if (v === 'todo') onPeriodo('', '')
    else if (v === 'mes') onPeriodo(`${hoje.slice(0, 7)}-01`, hoje)
    else if (v === 'hoje') onPeriodo(hoje, hoje)
    else { d.setUTCDate(d.getUTCDate() - 6); onPeriodo(dia(d), hoje) }
  }
  function imprimir(eventosImpressao = filtrados, recibo = false) {
    try {
      imprimirExtrato(`${recibo ? 'Recibo de pagamento' : 'Extrato financeiro'} • ${cliente}`, recibo ? 'Documento interno, sem valor fiscal' : `${periodo} • Tipo: ${tipo} • Busca: ${busca || 'nenhuma'}`, eventosImpressao, recibo ? undefined : resumo)
      setErro('')
    } catch (e) { setErro((e as Error).message) }
  }
  return <div className="statement-panel">
    <div className="statement-metrics">{[
      { titulo: 'Saldo anterior', valor: resumo.anterior, detalhe: 'Antes da data inicial', icon: Wallet, estilo: '' },
      { titulo: 'Entradas / créditos', valor: resumo.creditos, detalhe: 'Pagamentos e abatimentos', icon: ArrowDownLeft, estilo: 'statement-credit' },
      { titulo: 'Saídas / débitos', valor: resumo.debitos, detalhe: 'Compras no período', icon: ArrowUpRight, estilo: 'statement-debit' },
      { titulo: 'Saldo remanescente', valor: resumo.final, detalhe: 'Dívida ao fim do período', icon: Wallet, estilo: '' },
    ].map(c => <article key={c.titulo}><div><span>{c.titulo}</span><c.icon size={17} aria-hidden="true" /></div><strong className={c.estilo}>{valido ? moeda(c.valor) : '—'}</strong><small>{c.detalhe}</small></article>)}</div>
    <section className="fin-panel">
      <header className="statement-toolbar"><div><h2>Extrato financeiro</h2><p>Uma visão completa das movimentações de {cliente}.</p></div><div className="fin-actions"><button disabled={!valido} onClick={() => imprimir()}><Printer size={16} /> Exportar PDF</button><button disabled={!valido} onClick={() => exportarCSV(filtrados)}><Download size={16} /> Planilha CSV</button></div></header>
      <div className="fin-filters"><label>Data inicial<input ref={inicioRef} type="date" value={inicio} max={fim || undefined} onChange={e => onPeriodo(e.target.value, fim)} /></label><label>Data final<input type="date" value={fim} min={inicio || undefined} onChange={e => onPeriodo(inicio, e.target.value)} /></label><label>Tipo de transação<select aria-label="Tipo de transação" value={tipo} onChange={e => setTipo(e.target.value as TipoTransacao)}><option value="todas">Todas as transações</option><option value="compras">Compras / débitos</option><option value="pagamentos">Pagamentos / baixas</option><option value="ajustes">Devoluções / estornos</option></select></label><label className="fin-search">Buscar no extrato<div><Search size={17} /><input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Descrição, pedido ou forma" /></div></label></div>
      <div className="fin-shortcuts">{[['hoje', 'Hoje'], ['7', 'Últimos 7 dias'], ['mes', 'Mês atual'], ['todo', 'Todo o histórico']].map(([v, l]) => <button key={v} onClick={() => atalho(v)}>{l}</button>)}<button onClick={() => inicioRef.current?.focus()}>Personalizado</button><label className="statement-sort">Ordenação<select aria-label="Ordenação do extrato" value={ordem} onChange={e => setOrdem(e.target.value as typeof ordem)}><option value="recente">Mais recentes primeiro</option><option value="antiga">Mais antigas primeiro</option></select></label></div>
      <p className="statement-note">Créditos (+) reduzem a dívida; débitos (−) aumentam. Os indicadores consideram todo o período, e o saldo por linha mantém as movimentações ocultas pelos filtros.</p>
      {!valido && <p role="alert" className="fin-error">A data inicial deve ser anterior à data final.</p>}{erro && <p role="alert" className="fin-error">{erro}</p>}
      <div className="statement-count" role="status">{filtrados.length} movimentaç{filtrados.length === 1 ? 'ão' : 'ões'} encontrada{filtrados.length === 1 ? '' : 's'}</div>
      <TransactionList eventos={filtrados} ordem={ordem} onComprovante={onComprovante} onRecibo={evento => imprimir([evento], true)} />
      <footer className="statement-footer">Documento para conferência. Para salvar em PDF, use “Salvar como PDF” na impressão.</footer>
    </section>
  </div>
}

