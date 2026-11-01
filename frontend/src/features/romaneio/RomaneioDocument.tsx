import { CheckCircle2, ClipboardList, FileText, Leaf, Plus, RotateCcw, Search } from 'lucide-react'
import type { RomaneioVenda } from '../../services/VendaService'
import { dataCurta, dataHora, formas, moeda, normalizar } from '../financeiro/model'
import { quantidade, rotulosRegistro } from './model'
import type { OperacaoRomaneio, resumoOperacao } from './model'

interface Props {
  venda: RomaneioVenda
  operacao: OperacaoRomaneio
  resumo: ReturnType<typeof resumoOperacao>
  codigo: string
  qr: string
  busca: string
  setBusca: (valor: string) => void
  filtro: string
  setFiltro: (valor: string) => void
  podeEditar: boolean
  atualizando: boolean
  statusClasse: string
  onObservacao: () => void
}
export function RomaneioDocument({ venda, operacao, resumo, codigo, qr, busca, setBusca, filtro, setFiltro, podeEditar, atualizando, statusClasse, onObservacao }: Props) {
  const itensFiltrados = resumo.itens.filter(i => normalizar(i.produto).includes(normalizar(busca)) && (filtro === 'todos' || (filtro === 'pendentes' ? i.pendente > 0 : i.pendente === 0)))
  const retornos = operacao.registros.filter(r => r.tipo === 'DEVOLUCAO')
  const notasImpressao = operacao.registros.filter(r => ['SAIDA', 'OBSERVACAO'].includes(r.tipo) && r.detalhes.observacao)
  const responsavel = [...operacao.registros].reverse().find(r => r.detalhes.responsavel)?.detalhes.responsavel
  return (
    <article className="rom-document">
      <header className="rom-document-header"><div className="rom-identity">{venda.tenantLogo ? <img src={venda.tenantLogo} alt={`Logo de ${venda.tenantNome}`} /> : <span className="rom-logo"><Leaf size={26} /></span>}<div><h2>{venda.tenantNome}</h2><p>{venda.tenantDocumento || 'Romaneio de entrega e conferência'}</p>{venda.tenantTelefone && <p>{venda.tenantTelefone}</p>}{venda.tenantEndereco && <p>{venda.tenantEndereco}</p>}</div></div><div className="rom-code"><div><span className="rom-eyebrow">ROMANEIO DE VENDA</span><strong>{codigo}</strong><p>Emissão: {dataHora(venda.dataVenda)}</p><span className={`rom-badge rom-badge-${statusClasse}`}>{resumo.status}</span></div>{qr && <img src={qr} alt="QR Code para consultar o romaneio com acesso à loja" width={96} height={96} />}</div></header>
      <div className="rom-information"><section><h3><span>01</span> Destinatário</h3><dl><div><dt>Cliente</dt><dd>{venda.cliente}</dd></div><div><dt>CPF / CNPJ</dt><dd>{venda.clienteDocumento || 'Não informado'}</dd></div><div><dt>Endereço</dt><dd>{venda.clienteEndereco || 'Não informado'}</dd></div><div><dt>Telefone</dt><dd>{venda.clienteTelefone || 'Não informado'}</dd></div><div><dt>Responsável</dt><dd>{responsavel || 'A preencher no recebimento'}</dd></div></dl></section><section><h3><span>02</span> Dados da operação</h3><dl><div><dt>Pedido de origem</dt><dd>Venda #{venda.numeroVenda}</dd></div><div><dt>Produtos</dt><dd>{venda.itens.length} linhas de produtos</dd></div><div><dt>Vendedor</dt><dd>{venda.vendedor}</dd></div><div><dt>Entregador</dt><dd>{resumo.saida?.detalhes.entregador || 'Saída ainda não registrada'}</dd></div><div><dt>Data / hora de saída</dt><dd>{resumo.saida ? dataHora(resumo.saida.data) : '—'}</dd></div><div><dt>Pagamento</dt><dd>{venda.tipoVenda === 'PRAZO' ? `A prazo • ${venda.prazoDias} dias` : formas[venda.formaPagamento ?? ''] || 'À vista'}{venda.dataVencimento ? ` • Vence ${dataCurta(venda.dataVencimento)}` : ''}</dd></div></dl></section></div>
      <section className="rom-checklist"><div className="rom-section-heading"><div><h3><ClipboardList size={17} /> Checklist de produtos</h3><p>Compare as quantidades vendidas, entregues e ainda pendentes.</p></div><span className="rom-badge">{resumo.itens.length} produtos</span></div><div className="rom-filters rom-no-print"><label><Search size={16} /><input aria-label="Buscar produto no romaneio" type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar produto…" /></label><select aria-label="Filtrar conferência" value={filtro} onChange={e => setFiltro(e.target.value)}><option value="todos">Todos os produtos</option><option value="pendentes">Com pendências</option><option value="entregues">Entrega completa</option></select></div>
        <div className="rom-items-table"><table><thead><tr><th>Item / produto</th><th>Prevista</th><th>Entregue</th><th>Pendente</th><th>Valor total</th><th>Status / check</th></tr></thead><tbody>{resumo.itens.map(i => <tr key={i.id} className={!itensFiltrados.some(f => f.id === i.id) ? 'rom-filtered-row' : ''}><td><strong>{i.produto}</strong><small>{i.unidade} • {moeda(i.precoUnitario)} por unidade</small></td><td>{quantidade(i.quantidade)}<span className="rom-print-only"> {i.unidade}</span></td><td>{quantidade(i.entregue)}</td><td>{quantidade(i.pendente)}</td><td>{moeda(i.valorTotal)}</td><td><span className={`rom-badge rom-badge-${i.pendente ? 'warning' : 'success'} rom-no-print`}>{i.pendente ? 'Pendente' : 'Conferido'}</span><span className="rom-print-only">[　] Conferido</span></td></tr>)}</tbody></table></div>
        <div className="rom-item-cards rom-no-print">{itensFiltrados.map(i => <details key={i.id}><summary><strong>{i.produto}</strong><span className={`rom-badge rom-badge-${i.pendente ? 'warning' : 'success'}`}>{i.pendente ? 'Pendente' : 'Conferido'}</span></summary><div><p>Prevista: {quantidade(i.quantidade)} {i.unidade}</p><p>Entregue: {quantidade(i.entregue)} • Pendente: {quantidade(i.pendente)}</p><p>Devolvida: {quantidade(i.devolvido)} • Total: {moeda(i.valorTotal)}</p></div></details>)}</div>
        {!itensFiltrados.length && <p className="rom-empty rom-no-print">Nenhum produto encontrado para estes filtros.</p>}
        <div className="rom-document-total"><span>Total do pedido</span><strong>{moeda(venda.valorTotal)}</strong><small>Saldo devedor atual: {moeda(venda.saldo)}</small></div>
      </section>
      <section className="rom-returns"><div className="rom-section-heading"><div><h3><RotateCcw size={17} /> Devoluções / recolhimentos</h3><p>Produtos recebidos de volta, com reposição do estoque e ajuste financeiro.</p></div></div>{retornos.length ? <div className="rom-return-list">{retornos.map(r => <article key={r.id}><strong>{dataHora(r.data)}</strong><div>{r.detalhes.itens?.map(i => <p key={i.item_id}>{quantidade(i.quantidade)} × {venda.itens.find(v => v.id === i.item_id)?.produto || 'Produto'}</p>)}<small>{r.detalhes.observacao}</small></div><span className="rom-badge rom-badge-success">Registrada</span></article>)}</div> : <p className="rom-empty">Nenhuma devolução registrada neste histórico.</p>}{resumo.itens.some(i => i.devolvido > 0) && <div className="rom-return-balances">{resumo.itens.filter(i => i.devolvido > 0).map(i => <p key={i.id}>{i.produto}: <strong>{quantidade(i.devolvido)} devolvidos</strong> • Saldo disponível para devolução: {quantidade(i.disponivelDevolucao)} {i.unidade}</p>)}</div>}</section>
      <section className="rom-history"><div className="rom-section-heading"><h3><FileText size={17} /> Observações e histórico operacional</h3><button className="rom-no-print" disabled={!podeEditar || atualizando} onClick={onObservacao}><Plus size={15} /> Adicionar observação</button></div>{operacao.registros.length ? <ol>{[...operacao.registros].reverse().map(r => <li key={r.id}><CheckCircle2 size={16} /><div><strong>{rotulosRegistro[r.tipo]}</strong><small>{dataHora(r.data)}{r.usuario?.nome ? ` • ${r.usuario.nome}` : ''}</small>{r.detalhes.entregador && <p>Entregador: {r.detalhes.entregador}</p>}{r.detalhes.observacao && <p>{r.detalhes.observacao}</p>}</div></li>)}</ol> : <p className="rom-empty">Ainda não há anotações. Registre a saída para iniciar o acompanhamento.</p>}</section>
      <section className="rom-print-notes">{notasImpressao.length > 0 && <><h3>Observações para a entrega</h3>{notasImpressao.map(r => <p key={r.id}>{dataHora(r.data)} • {r.detalhes.observacao}</p>)}</>}</section><div className="rom-closing"><section className="rom-signatures"><div><span>Assinatura do entregador</span><small>Data: ____ / ____ / ______</small></div><div><span>Assinatura do responsável pelo recebimento</span><small>Nome: __________________________　Data: ____ / ____ / ______</small></div></section>
      <footer className="rom-document-footer"><span>Documento operacional, sem valor fiscal. Confira produtos e quantidades no recebimento.</span><span>Consulta autenticada pelo QR Code • {codigo}</span></footer></div>
    </article>
  )
}
