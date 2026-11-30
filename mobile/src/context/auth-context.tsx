import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/lib/supabase';

type AuthContextValue = {
  session: Session | null;
  carregando: boolean;
  configurado: boolean;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;

    const cliente = supabase;
    if (AppState.currentState === 'active') cliente.auth.startAutoRefresh();
    let ativo = true;
    const estadoApp = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') cliente.auth.startAutoRefresh();
      else cliente.auth.stopAutoRefresh();
    });
    const { data: { subscription } } = cliente.auth.onAuthStateChange((_event, novaSessao) => {
      if (!ativo) return;
      setSession(novaSessao);
      setCarregando(false);
    });

    void cliente.auth.getSession().then(({ data, error }) => {
      if (!ativo) return;
      setSession(error ? null : data.session);
      setCarregando(false);
    }).catch(() => {
      if (ativo) setCarregando(false);
    });

    return () => {
      ativo = false;
      estadoApp.remove();
      subscription.unsubscribe();
    };
  }, []);

  async function entrar(email: string, senha: string) {
    if (!supabase) throw new Error('Configure as variáveis Supabase no arquivo mobile/.env.');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error) throw new Error(error.message);
  }

  async function sair() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  }

  return (
    <AuthContext.Provider value={{ session, carregando, configurado: Boolean(supabase), entrar, sair }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return context;
}
