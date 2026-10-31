import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { formas, moeda, centavos } from './model'
import { registrarPagamento } from '../../services/FinanceiroService'
import type { Comprovante } from '../../services/FinanceiroService'
const horarioLocal = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) }
export function PaymentDialog({ clienteId, nome, vendaId, saldo, onClose, onSaved }: { clienteId: string; nome: string; vendaId: string | null; saldo: number; onClose: () => void; onSaved: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const trava = useRef(false)
  const [chave] = useState(() => crypto.randomUUID())
  const [valor, setValor] = useState(saldo.toFixed(2))
  const [forma, setForma] = useState('PIX')
  const [data, setData] = useState(horarioLocal)
  const [observacao, setObservacao] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close() }, [])
  async function salvar(e: React.FormEvent) {
    e.preventDefault(); if (trava.current) return
    const numero = Number(valor)
    if (!Number.isFinite(numero) || centavos(numero) <= 0 || centavos(numero) > centavos(saldo)) { setErro('Informe um valor maior que zero e até o saldo disponível.'); return }
    if (new Date(data).getTime() > Date.now()) { setErro('A data da transação não pode ser futura.'); return }
    if (arquivo && (arquivo.size > 2 * 1024 * 1024 || !['application/pdf', 'image/png', 'image/jpeg'].includes(arquivo.type))) { setErro('Utilize um PDF, PNG ou JPG de até 2 MB.'); return }
    trava.current = true; setSalvando(true); setErro('')
    try {
      let comprovante: Comprovante | null = null
      if (arquivo) {
        const base64 = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result).split(',')[1]); r.onerror = reject; r.readAsDataURL(arquivo) })
        comprovante = { nome: arquivo.name, tipo: arquivo.type, base64 }
      }
      await registrarPagamento({ clienteId, vendaId, valor: numero, forma, data: new Date(data).toISOString(), observacao, chave, comprovante })
      onSaved()
    } catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível registrar o pagamento.') }
    finally { trava.current = false; setSalvando(false) }
  }
  return <dialog ref={ref} className="fin-dialog" aria-labelledby="payment-title" onCancel={e => { e.preventDefault(); if (!salvando) onClose() }}>
    <form onSubmit={salvar}><header><div><span className="fin-eyebrow">REGISTRAR BAIXA</span><h2 id="payment-title">Receber pagamento</h2><p>{nome} • Saldo {moeda(saldo)}</p></div><button type="button" className="fin-icon" aria-label="Fechar pagamento" disabled={salvando} onClick={onClose}><X size={20} /></button></header>
      <p className="fin-notice">{vendaId ? 'Quitação integral deste pedido.' : 'Pagamento aplicado primeiro às compras mais antigas (FIFO).'} Registre somente valores já recebidos.</p>
      <fieldset disabled={salvando} className="fin-form"><label>Valor pago (R$)<input required type="number" step="0.01" min="0.01" max={saldo} readOnly={!!vendaId} value={valor} onChange={e => setValor(e.target.value)} /></label>
      <label>Forma de pagamento<select aria-label="Forma de pagamento" value={forma} onChange={e => setForma(e.target.value)}>{Object.entries(formas).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label>Data e hora da transação<input type="datetime-local" required value={data} onChange={e => setData(e.target.value)} /></label>
      <label>Observações<textarea maxLength={2000} value={observacao} onChange={e => setObservacao(e.target.value)} rows={3} /></label>
      <label>Comprovante (opcional)<input type="file" accept="application/pdf,image/png,image/jpeg" onChange={e => setArquivo(e.target.files?.[0] ?? null)} /><small>PDF, PNG ou JPG, até 2 MB.</small></label></fieldset>
      {erro && <p className="fin-error" role="alert">{erro}</p>}
      <footer><button type="button" disabled={salvando} onClick={onClose}>Cancelar</button><button className="fin-primary" disabled={salvando} type="submit">{salvando ? 'Registrando…' : 'Confirmar recebimento'}</button></footer>
    </form>
  </dialog>
}

