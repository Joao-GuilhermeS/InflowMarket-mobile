import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

interface Usuario {
  id: string
  auth_user_id: string
  tenant_id: string | null
  nome: string
  email: string
  perfil: 'DESENVOLVEDOR' | 'GERENTE' | 'VENDEDOR'
}

interface AuthContextData {
  session: Session | null
  user: User | null
  usuario: Usuario | null
  carregando: boolean
  sair: () => Promise<void>
}

const AuthContext = createContext<AuthContextData | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    let ativo = true
    let geracao = 0
    let recebeuEvento = false
    let sessaoAtual: Session | null = null
    const timers = new Set<number>()
    async function aplicarSessao(nova: Session | null, carregar = true) {
      const requisicao = ++geracao
      sessaoAtual = nova
      setSession(nova)
      setUser(nova?.user ?? null)
      if (!nova?.user) { setUsuario(null); setCarregando(false); return }
      if (carregar) setCarregando(true)
      try {
        const { data, error } = await supabase.from('usuario')
          .select('id, auth_user_id, tenant_id, nome, email, perfil, ativo')
          .eq('auth_user_id', nova.user.id).single()
        if (!ativo || requisicao !== geracao) return
        if (error) console.error('Erro ao buscar usuário:', error.message)
        setUsuario(!error && data?.ativo ? data : null)
      } catch {
        if (ativo && requisicao === geracao) setUsuario(null)
      } finally {
        if (ativo && requisicao === geracao) setCarregando(false)
      }
    }
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (ativo && !recebeuEvento) void aplicarSessao(session)
    }).catch(() => { if (ativo && !recebeuEvento) setCarregando(false) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      recebeuEvento = true
      // Do not await Supabase requests inside its Auth callback/lock.
      const timer = window.setTimeout(() => {
        timers.delete(timer)
        if (ativo) void aplicarSessao(session)
      }, 0)
      timers.add(timer)
    })
    const atualizarPerfil = () => { if (sessaoAtual) void aplicarSessao(sessaoAtual, false) }
    window.addEventListener('focus', atualizarPerfil)
    const interval = window.setInterval(atualizarPerfil, 60000)
    return () => {
      ativo = false; geracao++; subscription.unsubscribe()
      window.removeEventListener('focus', atualizarPerfil)
      window.clearInterval(interval)
      timers.forEach(timer => window.clearTimeout(timer))
    }
  }, [])

  async function sair() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error('Erro ao sair:', error.message)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        usuario,
        carregando,
        sair,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }

  return context
}