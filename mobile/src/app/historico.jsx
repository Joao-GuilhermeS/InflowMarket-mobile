import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Screen, SectionTitle } from '../components/screen';
import { Colors, Spacing } from '../constants/theme';
import { listarHistorico } from '../controllers/operacoes-controller';

export default function HistoricoScreen() {
  const banco = useSQLiteContext();
  const [registros, setRegistros] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setRegistros(await listarHistorico(banco));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar o histórico.');
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  return (
    <Screen title="Histórico" subtitle="Operações relevantes registradas pelo sistema.">
      <View style={styles.toolbar}>
        <SectionTitle>Últimos registros</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => void carregar()} style={styles.refresh}><Text style={styles.refreshText}>Atualizar</Text></Pressable>
      </View>
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {!carregando && !erro && registros.length === 0 ? <Text style={styles.empty}>Nenhuma operação registrada.</Text> : null}
      {!carregando && registros.map((registro) => (
        <View key={registro.id} style={styles.card}>
          <View style={styles.titleLine}>
            <Text style={styles.name}>{registro.entidade} · {registro.acao}</Text>
            <Text style={styles.id}>#{registro.entidade_id}</Text>
          </View>
          <Text style={styles.detail}>{registro.descricao}</Text>
          <Text style={styles.detail}>{registro.responsavel} · {new Date(registro.data).toLocaleString('pt-BR')}</Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  refresh: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  refreshText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 7 },
  titleLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  id: { color: Colors.primaryDark, fontSize: 12, fontWeight: '700' },
  detail: { color: Colors.muted, fontSize: 13, lineHeight: 18 },
  empty: { color: Colors.muted, fontSize: 14, padding: Spacing.medium },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
});
