import { useEffect, useRef, useState } from 'react'
import { X, ShieldCheck, ShoppingCart } from 'lucide-react'
import type { AcaoEquipe, UsuarioEquipe } from '../../services/UsuarioService'
import { gerenciarEquipe } from '../../services/UsuarioService'

export function UserDialog({ tenantId, acao, usuario, onClose, onSaved }: { tenantId: string; acao: AcaoEquipe; usuario?: UsuarioEquipe; onClose: () => void; onSaved: (mensagem: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const trava = useRef(false)
  const [nome, setNome] = useState(usuario?.nome ?? '')
  const [email, setEmail] = useState(usuario?.email ?? '')
  const [senha, setSenha] = useState('')
  const [perfil, setPerfil] = useState<'GERENTE' | 'VENDEDOR'>(usuario?.perfil ?? 'VENDEDOR')
  const [busy, setBusy] = useState(false)
  const [erro, setErro] = useState('')
  const formulario = acao === 'criar' || acao === 'editar'
  const titulo = acao === 'criar' ? 'Novo usuário' : acao === 'editar' ? 'Editar perfil' : acao === 'senha' ? 'Redefinir senha' : acao === 'excluir' ? 'Excluir usuário' : usuario?.ativo ? 'Desativar usuário' : 'Ativar usuário'
  useEffect(() => { const node = dialog.current!; node.showModal(); return () => node.close() }, [])
  async function salvar(event: React.FormEvent) {
    event.preventDefault()
    if (trava.current) return
    trava.current = true; setBusy(true); setErro('')
    try {
      const result = await gerenciarEquipe(tenantId, acao, usuario?.id, { nome: nome.trim(), email: email.trim(), senha, perfil, ativo: !usuario?.ativo, versao: usuario?.versao })
      onSaved(result.aviso ?? (acao === 'criar' ? 'Usuário cadastrado. A conta já pode entrar com a senha inicial.' : acao === 'senha' ? 'Senha redefinida.' : acao === 'excluir' ? 'Usuário excluído da equipe. Histórico preservado.' : 'Usuário atualizado.'))
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.') }
    finally { trava.current = false; setBusy(false) }
  }
  return <dialog ref={dialog} className="fin-dialog team-dialog" aria-labelledby="team-dialog-title" onCancel={e => { e.preventDefault(); if (!busy) onClose() }}><form onSubmit={salvar}>
    <header><div><span className="fin-eyebrow">EQUIPE DA LOJA</span><h2 id="team-dialog-title">{titulo}</h2>{usuario && <p>{usuario.nome}</p>}</div><button type="button" className="fin-icon" aria-label="Fechar formulário" disabled={busy} onClick={onClose}><X size={20} /></button></header>
    <fieldset className="fin-form" disabled={busy}>
      {formulario && <><label>Nome completo<input autoFocus required minLength={2} maxLength={150} autoComplete="name" value={nome} onChange={e => setNome(e.target.value)} /></label><label>E-mail de acesso<input required type="email" maxLength={150} autoComplete="email" readOnly={acao === 'editar'} value={email} onChange={e => setEmail(e.target.value)} />{acao === 'editar' && <small>O e-mail identifica a conta de acesso e é preservado na edição.</small>}</label></>}
      {(acao === 'criar' || acao === 'senha') && <label>{acao === 'criar' ? 'Senha inicial' : 'Nova senha'}<input autoFocus={acao === 'senha'} required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={senha} onChange={e => setSenha(e.target.value)} /><small>De 8 a 128 caracteres. Entregue a senha ao titular por um canal privado.</small></label>}
      {formulario && <><label>Perfil de acesso<select value={perfil} onChange={e => setPerfil(e.target.value as typeof perfil)}><option value="VENDEDOR">Vendedor</option><option value="GERENTE">Gerente</option></select></label><div className="team-permissions" role="status">{perfil === 'GERENTE' ? <ShieldCheck size={22} /> : <ShoppingCart size={22} />}<div><strong>{perfil === 'GERENTE' ? 'Gerente · Administração completa' : 'Vendedor · Operação de vendas'}</strong><p>{perfil === 'GERENTE' ? 'Acessa vendas, financeiro, cadastros, entradas, fornecedores e gestão da equipe.' : 'Acessa Nova venda, Vendas e consulta de Clientes e Produtos. Não altera cadastros nem acessa financeiro ou configurações.'}</p></div></div></>}
      {acao === 'status' && <p className="fin-notice">{usuario?.ativo ? 'Esta conta perderá o acesso aos dados da loja. Você poderá ativá-la novamente.' : 'Esta conta poderá voltar a acessar a loja com seu perfil atual.'}</p>}
      {acao === 'excluir' && <p className="fin-notice">O acesso de {usuario?.nome} será removido da equipe. As vendas e os registros históricos serão preservados. Esta ação não pode ser desfeita nesta tela.</p>}
    </fieldset>
    {erro && <p className="fin-error" role="alert">{erro}</p>}
    <footer><button type="button" disabled={busy} onClick={onClose}>Cancelar</button><button type="submit" className="fin-primary" disabled={busy}>{busy ? 'Salvando…' : formulario ? 'Salvar usuário' : acao === 'senha' ? 'Redefinir senha' : 'Confirmar'}</button></footer>
  </form></dialog>
}
