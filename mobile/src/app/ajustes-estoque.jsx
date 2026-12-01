import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../components/action-button';
import { Notice, Screen, SectionTitle } from '../components/screen';
import { Colors, Spacing } from '../constants/theme';
import { listarProdutos } from '../services/catalogo-service';
import { ajustarEstoque, listarAjustesEstoque } from '../services/operacoes-service';

export default function AjustesEstoqueScreen() {
  const banco = useSQLiteContext();
  const [produtos, setProdutos] = useState([]);
  const [ajustes, setAjustes] = useState([]);
  const [produto, setProduto] = useState(null);
  const [variacao, setVariacao] = useState('');
  const [motivo, setMotivo] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const [mensagem, setMensagem] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [listaProdutos, historico] = await Promise.all([listarProdutos(banco), listarAjustesEstoque(banco)]);
      setProdutos(listaProdutos);
      setAjustes(historico);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar os ajustes.');
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  async function salvar() {
    const quantidade = Number(variacao.replace(',', '.'));
    if (!produto) return setErro('Selecione um produto.');
    if (!Number.isFinite(quantidade) || quantidade === 0) return setErro('Informe uma variação diferente de zero. Use sinal negativo para retirar.');
    if (!motivo.trim()) return setErro('Informe o motivo do ajuste.');
    setSalvando(true);
    setErro(null);
    try {
      await ajustarEstoque(banco, { produto_id: produto.id, variacao: quantidade, motivo: motivo.trim(), responsavel: 'Aplicativo' });
      setModalAberto(false);
      setMensagem(`Estoque de ${produto.nome} atualizado.`);
      setVariacao('');
      setMotivo('');
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível ajustar o estoque.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Screen title="Ajustes de estoque" subtitle="Registre correções com motivo e responsável.">
      <ActionButton onPress={() => { setErro(null); setModalAberto(true); }} title="Novo ajuste" />
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      <SectionTitle>Movimentações registradas</SectionTitle>
      {!carregando && ajustes.length === 0 ? <Text style={styles.empty}>Nenhum ajuste de estoque registrado.</Text> : null}
      {!carregando && ajustes.map((ajuste) => (
        <View key={ajuste.id} style={styles.card}>
          <Text style={styles.name}>{ajuste.produto} · {Number(ajuste.variacao) > 0 ? '+' : ''}{ajuste.variacao}</Text>
          <Text style={styles.detail}>{ajuste.motivo}</Text>
          <Text style={styles.detail}>{ajuste.responsavel} · {new Date(ajuste.data).toLocaleString('pt-BR')}</Text>
        </View>
      ))}

      <Modal animationType="slide" onRequestClose={() => setModalAberto(false)} transparent visible={modalAberto}>
        <View style={styles.backdrop}><View style={styles.modal}>
          <Text style={styles.modalTitle}>Novo ajuste de estoque</Text>
          <Text style={styles.label}>Produto</Text>
          <ScrollView contentContainerStyle={styles.options} style={styles.productOptions}>{produtos.map((item) => (
            <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: produto?.id === item.id }} onPress={() => setProduto(item)} style={[styles.option, produto?.id === item.id && styles.optionSelected]}>
              <Text style={[styles.optionText, produto?.id === item.id && styles.optionTextSelected]}>{item.nome}</Text>
            </Pressable>
          ))}</ScrollView>
          {produto ? <Text style={styles.detail}>Disponível: {produto.quantidade_estoque} {produto.unidade}</Text> : null}
          <Text style={styles.label}>Variação (ex.: 3 ou -2)</Text>
          <TextInput accessibilityLabel="Variação do estoque" keyboardType="numbers-and-punctuation" onChangeText={(texto) => setVariacao(texto.replace(',', '.'))} placeholder="+ ou -" style={styles.input} value={variacao} />
          <Text style={styles.label}>Motivo</Text>
          <TextInput accessibilityLabel="Motivo do ajuste" multiline onChangeText={setMotivo} placeholder="Ex.: contagem física" style={[styles.input, styles.multiline]} value={motivo} />
          {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
          <View style={styles.actions}>
            <View style={styles.action}><ActionButton disabled={salvando} onPress={() => setModalAberto(false)} secondary title="Cancelar" /></View>
            <View style={styles.action}><ActionButton disabled={salvando} onPress={() => void salvar()} title={salvando ? 'Salvando…' : 'Salvar ajuste'} /></View>
          </View>
        </View></View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 8 },
  name: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  detail: { color: Colors.muted, fontSize: 13, lineHeight: 18 },
  empty: { color: Colors.muted, fontSize: 14, padding: Spacing.medium },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: '#18323599', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: Spacing.large, paddingBottom: Spacing.xlarge, gap: 10 },
  modalTitle: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  label: { color: Colors.text, fontSize: 14, fontWeight: '600', marginTop: 4 },
  input: { minHeight: 48, backgroundColor: Colors.surface, color: Colors.text, borderColor: Colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, fontSize: 15 },
  multiline: { minHeight: 72, paddingTop: 12, textAlignVertical: 'top' },
  productOptions: { maxHeight: 120 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, backgroundColor: Colors.surface },
  optionSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  optionText: { color: Colors.text, fontSize: 13, fontWeight: '600' },
  optionTextSelected: { color: '#FFFFFF' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  action: { flex: 1 },
});
