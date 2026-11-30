import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { Screen } from '@/components/screen';
import { useAuth } from '@/context/auth-context';
import { Colors, Spacing } from '@/constants/theme';

export default function LoginScreen() {
  const { configurado, entrar, carregando, session } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (session) return <Redirect href="/(tabs)" />;

  async function entrarNoSistema() {
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email, senha);
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Não foi possível entrar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Screen title="Entrar" subtitle="Acesse sua loja no InflowMarket.">
      <View style={styles.form}>
        {!configurado ? (
          <Text style={styles.notice}>Configure EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY no arquivo mobile/.env para habilitar o login.</Text>
        ) : null}
        <Text style={styles.label}>E-mail</Text>
        <TextInput
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="voce@exemplo.com"
          placeholderTextColor={Colors.muted}
          style={styles.input}
          value={email}
        />
        <Text style={styles.label}>Senha</Text>
        <TextInput
          autoCapitalize="none"
          autoComplete="password"
          onChangeText={setSenha}
          onSubmitEditing={() => void entrarNoSistema()}
          placeholder="Sua senha"
          placeholderTextColor={Colors.muted}
          secureTextEntry
          style={styles.input}
          value={senha}
        />
        {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
        <ActionButton disabled={!configurado || carregando || enviando || !email.trim() || !senha} onPress={() => void entrarNoSistema()} title={enviando ? 'Entrando…' : 'Entrar'} />
        {carregando ? <ActivityIndicator color={Colors.primary} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 16, padding: Spacing.large, gap: 12 },
  label: { color: Colors.text, fontSize: 14, fontWeight: '600', marginTop: 2 },
  input: { minHeight: 50, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, color: Colors.text, paddingHorizontal: 14, fontSize: 16 },
  notice: { color: Colors.primaryDark, backgroundColor: '#E7F3F1', borderRadius: 10, padding: 12, lineHeight: 19 },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
});
