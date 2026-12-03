import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../../components/action-button';
import { Notice, Screen, SectionTitle } from '../../components/screen';
import { Colors, Spacing } from '../../constants/theme';
import { listarVendas } from '../../controllers/comercial-controller';

export default function VendasScreen() {
  const banco = useSQLiteContext();
  const router = useRouter();
  const [vendas, setVendas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [mensagem, setMensagem] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setVendas(await listarVendas(banco));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar as vendas.');
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  return (
    <Screen title="Vendas" subtitle="Consulte as operações e abra o romaneio de cada venda.">
      <View style={styles.toolbar}>
        <SectionTitle>Histórico de vendas</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => void carregar()} style={styles.refresh}>
          <Text style={styles.refreshText}>Atualizar</Text>
        </Pressable>
      </View>
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {!carregando && erro ? <ActionButton onPress={() => void carregar()} secondary title="Tentar novamente" /> : null}
      {!carregando && !erro && vendas.length === 0 ? <Text style={styles.empty}>Nenhuma venda registrada.</Text> : null}
      {!carregando && !erro ? vendas.map((venda) => (
        <View key={venda.id} style={styles.card}>
          <View style={styles.titleLine}>
            <Text style={styles.name}>Venda #{venda.id}</Text>
            <Text style={[styles.status, statusStyle(venda.status)]}>{venda.status}</Text>
          </View>
          <Text style={styles.detail}>{venda.cliente || 'Venda sem cliente'}</Text>
          <Text style={styles.detail}>{new Date(venda.data).toLocaleString('pt-BR')}</Text>
          <Text style={styles.detail}>Pagamento: {venda.forma_pagamento}</Text>
          <View style={styles.totalLine}>
            <Text style={styles.total}>Total {moeda(venda.total)}</Text>
            <Text style={styles.detail}>Saldo {moeda(venda.saldo)}</Text>
          </View>
          <ActionButton onPress={() => { setMensagem(null); router.push(`/romaneios?id=${venda.id}`); }} secondary title="Abrir romaneio" />
        </View>
      )) : null}
    </Screen>
  );
}

function moeda(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function statusStyle(status) {
  if (status === 'PAGA') return styles.statusPaid;
  if (status === 'VENCIDA') return styles.statusLate;
  return styles.statusOpen;
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  refresh: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  refreshText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 8 },
  titleLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  status: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20, overflow: 'hidden', fontSize: 11, fontWeight: '800' },
  statusPaid: { color: Colors.success, backgroundColor: '#E7F5EC' },
  statusLate: { color: Colors.danger, backgroundColor: '#FCEAEA' },
  statusOpen: { color: Colors.primaryDark, backgroundColor: '#E7F3F1' },
  detail: { color: Colors.muted, fontSize: 13, lineHeight: 18 },
  totalLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  total: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  empty: { color: Colors.muted, fontSize: 14, padding: Spacing.medium },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
});
