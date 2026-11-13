import { Ellipsis, Pencil, KeyRound, UserRoundCheck, UserRoundX, Trash2 } from 'lucide-react'
import type { AcaoEquipe, UsuarioEquipe } from '../../services/UsuarioService'

export function UserActions({ usuario, proprio, onAction }: { usuario: UsuarioEquipe; proprio: boolean; onAction: (acao: AcaoEquipe, usuario: UsuarioEquipe) => void }) {
  return <details className="team-actions"><summary aria-label={`Ações de ${usuario.nome}`}><Ellipsis size={20} /></summary><div>{([
    ['editar', 'Editar perfil', Pencil, false], ['senha', 'Redefinir senha', KeyRound, !usuario.ativo],
    ['status', usuario.ativo ? 'Desativar' : 'Ativar', usuario.ativo ? UserRoundX : UserRoundCheck, proprio], ['excluir', 'Excluir', Trash2, proprio],
  ] as const).map(([acao, label, Icon, disabled]) => <button key={acao} type="button" disabled={disabled} onClick={e => { e.currentTarget.closest('details')?.removeAttribute('open'); onAction(acao, usuario) }}><Icon size={16} />{label}</button>)}</div></details>
}
