import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { RomaneioVenda } from '../../services/VendaService'
import { registrarOperacao } from '../../services/RomaneioService'
import { moeda } from '../financeiro/model'
import { quantidade, resumoOperacao, rotulosRegistro } from './model'
import type { DetalhesRegistro, OperacaoRomaneio, TipoRegistro } from './model'

interface Props { venda: RomaneioVenda; operacao: OperacaoRomaneio; tipo: TipoRegistro; onClose: () => void; onSaved: () => void }
const dataLocal = (d: Date) => { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19) }
export function OperationDialog({ venda, operacao, tipo, onClose, onSaved }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const trava = useRef(false)
  const [chave] = useState(() => crypto.randomUUID())
  const [instanteInicial] = useState(() => new Date())
  const [data, setData] = useState(() => dataLocal(instanteInicial))
  const [dataEditada, setDataEditada] = useState(false)
  const [entregador, setEntregador] = useState('')
  const [responsavel, setResponsavel] = useState('')
  const [observacao, setObservacao] = useState('')
  const [valores, setValores] = useState<Record<string, string>>({})
  const [confirmado, setConfirmado] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const resumo = resumoOperacao(venda, operacao)
  const temItens = tipo === 'ENTREGA' || tipo === 'DEVOLUCAO'
  const itens = resumo.itens.filter(i => tipo === 'DEVOLUCAO' ? i.disponivelDevolucao > 0 : i.pendente > 0)
  const total = itens.reduce((s, i) => s + Math.round(Number(valores[i.id] || 0) * i.precoUnitario * 100), 0) / 100
  const estorno = Math.max(0, Math.round((total - venda.saldo) * 100) / 100)
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close() }, [])
  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (trava.current) return
    const selecionados = itens.map(i => ({ item_id: i.id, quantidade: Number(valores[i.id] || 0) })).filter(i => i.quantidade > 0)
    if (temItens && !selecionados.length) { setErro('Informe a quantidade de pelo menos um produto.'); return }
    if (Object.values(valores).some(v => !Number.isFinite(Number(v)) || Number(v) < 0)) { setErro('Informe quantidades válidas.'); return }
    const detalhes: DetalhesRegistro = { observacao: observacao.trim() }
    if (temItens) detalhes.itens = selecionados
    if (tipo === 'SAIDA') detalhes.entregador = entregador.trim()
    if (responsavel.trim()) detalhes.responsavel = responsavel.trim()
    if (tipo === 'DEVOLUCAO') detalhes.estorno_confirmado = confirmado
    trava.current = true; setSalvando(true); setErro('')
    try { await registrarOperacao(venda.id, tipo, (dataEditada ? new Date(data) : instanteInicial).toISOString(), detalhes, chave); onSaved() }
    catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível registrar a operação.') }
    finally { trava.current = false; setSalvando(false) }
  }
  return <dialog ref={ref} className="rom-dialog" aria-labelledby="operation-title" onCancel={e => { e.preventDefault(); if (!salvando) onClose() }}>
    <form onSubmit={salvar}><header><div><span className="rom-eyebrow">ROMANEIO #{venda.numeroRomaneio}</span><h2 id="operation-title">{rotulosRegistro[tipo]}</h2></div><button type="button" aria-label="Fechar registro" disabled={salvando} onClick={onClose}><X size={19} /></button></header>
      <fieldset disabled={salvando}>
        <label>Data e hora<input type="datetime-local" step="1" required value={data} onChange={e => { setData(e.target.value); setDataEditada(true) }} /></label>
        {tipo === 'SAIDA' && <label>Motorista / entregador<input required maxLength={150} value={entregador} onChange={e => setEntregador(e.target.value)} /></label>}
        {(tipo === 'SAIDA' || tipo === 'ENTREGA') && <label>Responsável pelo recebimento<input maxLength={150} value={responsavel} onChange={e => setResponsavel(e.target.value)} /></label>}
        {temItens && <div className="rom-form-items"><div><strong>Produtos desta operação</strong><button type="button" onClick={() => setValores(Object.fromEntries(itens.map(i => [i.id, String(tipo === 'DEVOLUCAO' ? i.disponivelDevolucao : i.pendente)])))}>Preencher saldo</button></div>{itens.map(i => <label key={i.id}><span>{i.produto}<small>Disponível: {quantidade(tipo === 'DEVOLUCAO' ? i.disponivelDevolucao : i.pendente)} {i.unidade}</small></span><input aria-label={`Quantidade de ${i.produto}`} type="number" min="0" max={tipo === 'DEVOLUCAO' ? i.disponivelDevolucao : i.pendente} step="0.001" value={valores[i.id] ?? ''} placeholder="0" onChange={e => setValores({ ...valores, [i.id]: e.target.value })} /></label>)}</div>}
        <label>{tipo === 'DEVOLUCAO' ? 'Motivo da devolução' : 'Observações'}<textarea rows={3} required={tipo === 'DEVOLUCAO' || tipo === 'OBSERVACAO'} maxLength={2000} value={observacao} onChange={e => setObservacao(e.target.value)} /></label>
        {tipo === 'DEVOLUCAO' && <div className="rom-notice"><p>Total da devolução: <strong>{moeda(total)}</strong></p><p>Abatimento da dívida: {moeda(Math.min(total, venda.saldo))}</p><p>Estorno externo: {moeda(estorno)}</p><small>Os produtos retornarão ao estoque. O sistema registra o estorno; a transferência do dinheiro é feita fora dele.</small>{estorno > 0 && <label className="rom-checkbox"><input type="checkbox" required checked={confirmado} onChange={e => setConfirmado(e.target.checked)} />Confirmo que o estorno de {moeda(estorno)} foi realizado ao cliente.</label>}</div>}
      </fieldset>
      {erro && <p className="rom-error" role="alert">{erro}</p>}
      <footer><button type="button" disabled={salvando} onClick={onClose}>Cancelar</button><button type="submit" className="rom-primary" disabled={salvando || (temItens && !itens.length)}>{salvando ? 'Salvando…' : 'Confirmar registro'}</button></footer>
    </form>
  </dialog>
}
