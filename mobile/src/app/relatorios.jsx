import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { InfoCard, Screen, SectionTitle } from '../components/screen';
import { Colors } from '../constants/theme';
import { obterRelatorio } from '../controllers/operacoes-controller';

export default function RelatoriosScreen() {
  const banco = useSQLiteContext();
  const [resumo, setResumo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setResumo(await obterRelatorio(banco));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar os relatórios.');
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  return (
    <Screen title="Relatórios" subtitle="Indicadores simples de estoque e operação.">
      <View style={styles.toolbar}>
        <SectionTitle>Resumo operacional</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => void carregar()} style={styles.refresh}><Text style={styles.refreshText}>Atualizar</Text></Pressable>
      </View>
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {resumo ? <View style={styles.grid}>
        <InfoCard label="Produtos ativos" value={String(resumo.produtos)} detail="Catálogo" />
        <InfoCard label="Estoque baixo" value={String(resumo.estoque_baixo)} detail="Até 5 unidades" />
        <InfoCard label="Reposições" value={String(resumo.entradas)} detail="Entradas registradas" />
        <InfoCard label="Vendas" value={String(resumo.vendas)} detail="Operações registradas" />
        <InfoCard label="Total vendido" value={moeda(resumo.total_vendido)} detail="Valor bruto registrado" />
        <InfoCard label="Devolvido" value={moeda(resumo.total_devolvido)} detail="Estornos externos registrados" />
        <InfoCard label="A receber" value={moeda(resumo.total_a_receber)} detail="Saldo de vendas a prazo" />
      </View> : null}
    </Screen>
  );
}

function moeda(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  refresh: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  refreshText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
});
