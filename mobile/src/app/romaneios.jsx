import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../components/action-button';
import { Screen, SectionTitle } from '../components/screen';
import { Colors, Spacing } from '../constants/theme';
import { listarRomaneios, obterRomaneio } from '../controllers/comercial-controller';

export default function RomaneiosScreen() {
  const banco = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [vendas, setVendas] = useState([]);
  const [venda, setVenda] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      if (id) setVenda(await obterRomaneio(banco, String(id)));
      else setVendas(await listarRomaneios(banco));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar os romaneios.');
    } finally {
      setCarregando(false);
    }
  }, [banco, id]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  async function compartilhar() {
    if (!venda) return;
    const itens = (venda.itens ?? []).map((item) => `• ${item.quantidade} ${item.unidade || 'un'} ${item.produto} — ${moeda(item.total)}`).join('\n');
    const conteudo = [
      `ROMANEIO DA VENDA #${venda.id}`,
      `Data: ${new Date(venda.data).toLocaleString('pt-BR')}`,
      `Cliente: ${venda.cliente || 'Venda sem cliente'}`,
      '',
      'Itens:',
      itens || 'Itens não disponíveis neste dispositivo.',
      '',
      `Total: ${moeda(venda.total)}`,
      `Pagamento: ${venda.forma_pagamento}`,
    ].join('\n');
    await Share.share({ title: `Romaneio da venda ${venda.id}`, message: conteudo });
  }

  return (
    <Screen title="Romaneios" subtitle={id ? `Separação da venda #${id}.` : 'Pedidos preparados para conferência e entrega.'}>
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {!carregando && erro ? <ActionButton onPress={() => void carregar()} secondary title="Tentar novamente" /> : null}
      {!id && !carregando && !erro ? <>
        <SectionTitle>Romaneios disponíveis</SectionTitle>
        {vendas.length === 0 ? <Text style={styles.empty}>Nenhuma venda disponível para romaneio.</Text> : vendas.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.name}>Venda #{item.id}</Text>
            <Text style={styles.detail}>{item.cliente || 'Venda sem cliente'}</Text>
            <Text style={styles.detail}>{new Date(item.data).toLocaleString('pt-BR')} · {moeda(item.total)}</Text>
            <ActionButton onPress={() => router.push(`/romaneios?id=${item.id}`)} title="Ver romaneio" />
          </View>
        ))}
      </> : null}
      {id && !carregando && venda ? <>
        <View style={styles.card}>
          <Text style={styles.name}>Venda #{venda.id}</Text>
          <Text style={styles.detail}>Cliente: {venda.cliente || 'Venda sem cliente'}</Text>
          <Text style={styles.detail}>Data: {new Date(venda.data).toLocaleString('pt-BR')}</Text>
          <Text style={styles.detail}>Forma de pagamento: {venda.forma_pagamento}</Text>
        </View>
        <SectionTitle>Itens para separação</SectionTitle>
        {(venda.itens ?? []).map((item) => (
          <View key={item.id} style={styles.item}>
            <View style={styles.itemDescription}>
              <Text style={styles.name}>{item.produto}</Text>
              <Text style={styles.detail}>{Number(item.quantidade).toLocaleString('pt-BR')} {item.unidade || 'un'} × {moeda(item.preco_unitario)}</Text>
            </View>
            <Text style={styles.itemTotal}>{moeda(item.total)}</Text>
          </View>
        ))}
        <View style={styles.totalLine}><Text style={styles.totalLabel}>Total</Text><Text style={styles.total}>{moeda(venda.total)}</Text></View>
        <ActionButton onPress={() => void compartilhar()} title="Compartilhar romaneio" />
        <ActionButton onPress={() => router.back()} secondary title="Voltar" />
      </> : null}
    </Screen>
  );
}

function moeda(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 8 },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 12, padding: Spacing.medium },
  itemDescription: { flex: 1, gap: 4 },
  name: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  detail: { color: Colors.muted, fontSize: 13, lineHeight: 18 },
  itemTotal: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  totalLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  totalLabel: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  total: { color: Colors.primaryDark, fontSize: 20, fontWeight: '800' },
  empty: { color: Colors.muted, fontSize: 14, padding: Spacing.medium },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
});
