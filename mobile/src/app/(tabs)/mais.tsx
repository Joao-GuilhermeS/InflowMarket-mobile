import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';

import { ActionButton } from '@/components/action-button';
import { Screen } from '@/components/screen';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';

const modules = [
  ['Clientes', '/clientes'],
  ['Financeiro', '/financeiro'],
  ['Entradas de mercadoria', '/entradas'],
  ['Fornecedores', '/fornecedores'],
  ['Usuários e permissões', '/usuarios'],
  ['Romaneios', '/romaneios'],
] as const;

export default function MoreScreen() {
  const { sair } = useAuth();
  const [erroSaida, setErroSaida] = useState<string | null>(null);

  async function sairDaConta() {
    try {
      await sair();
      router.replace('/login');
    } catch (error) {
      setErroSaida(error instanceof Error ? error.message : 'Não foi possível sair da conta.');
    }
  }

  return <Screen title="Mais módulos" subtitle="Acesse as demais áreas do InflowMarket.">
    <View style={styles.list}>{modules.map(([label, href]) => <Link key={href} href={href} asChild><Pressable style={styles.link}><Text style={styles.linkText}>{label}</Text><Text style={styles.arrow}>›</Text></Pressable></Link>)}</View>
    {erroSaida ? <Text accessibilityRole="alert" style={styles.error}>{erroSaida}</Text> : null}
    <ActionButton onPress={() => void sairDaConta()} secondary title="Sair da conta" />
  </Screen>;
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  link: { minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, paddingHorizontal: 16, alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  linkText: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  arrow: { color: Colors.muted, fontSize: 24 },
  error: { color: Colors.danger, fontSize: 14 },
});
