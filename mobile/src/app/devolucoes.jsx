import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../components/action-button';
import { Notice, Screen, SectionTitle } from '../components/screen';
import { Colors, Spacing } from '../constants/theme';
import { listarVendas, obterVenda } from '../services/comercial-service';
import { criarDevolucao, listarDevolucoes } from '../services/operacoes-service';

export default function DevolucoesScreen() {
  const banco = useSQLiteContext();
  const [vendas, setVendas] = useState([]);
  const [devolucoes, setDevolucoes] = useState([]);
  const [venda, setVenda] = useState(null);
  const [item, setItem] = useState(null);
  const [quantidade, setQuantidade] = useState('1');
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
      const [historico, registros] = await Promise.all([listarVendas(banco), listarDevolucoes(banco)]);
      setVendas(historico);
      setDevolucoes(registros);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar as devoluções.');
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  async function abrir(vendaResumo) {
    setErro(null);
    try {
      const detalhada = await obterVenda(banco, vendaResumo.id);
      setVenda(detalhada);
      setItem(detalhada.itens?.[0] ?? null);
      setQuantidade('1');
      setMotivo('');
      setModalAberto(true);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível consultar os itens da venda.');
    }
  }

  async function salvar() {
    const quantidadeNumerica = Number(quantidade.replace(',', '.'));
    if (!item) return setErro('Selecione um item da venda.');
    if (!Number.isFinite(quantidadeNumerica) || quantidadeNumerica <= 0) return setErro('Informe uma quantidade maior que zero.');
    if (!motivo.trim()) return setErro('Informe o motivo da devolução.');
    setSalvando(true);
    setErro(null);
    try {
      await criarDevolucao(banco, {
        venda_id: venda.id,
        item_venda_id: item.id,
        quantidade: quantidadeNumerica,
        motivo: motivo.trim(),
        responsavel: 'Aplicativo',
      });
      setModalAberto(false);
      setMensagem('Devolução registrada. O estoque e o saldo da venda foram atualizados. O estorno financeiro é externo.');
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível registrar a devolução.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Screen title="Devoluções" subtitle="Registre itens devolvidos e atualize o estoque.">
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      <SectionTitle>Vendas recentes</SectionTitle>
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {!carregando && vendas.length === 0 ? <Text style={styles.empty}>Nenhuma venda disponível.</Text> : null}
      {!carregando && vendas.map((itemVenda) => (
        <View key={itemVenda.id} style={styles.card}>
          <Text style={styles.name}>Venda #{itemVenda.id} · {itemVenda.cliente || 'Sem cliente'}</Text>
          <Text style={styles.detail}>{new Date(itemVenda.data).toLocaleString('pt-BR')} · total {moeda(itemVenda.total)}</Text>
          <ActionButton onPress={() => void abrir(itemVenda)} secondary title="Registrar devolução" />
        </View>
      ))}

      <SectionTitle>Devoluções registradas</SectionTitle>
      {!carregando && devolucoes.length === 0 ? <Text style={styles.empty}>Nenhuma devolução registrada.</Text> : null}
      {!carregando && devolucoes.map((registro) => (
        <View key={registro.id} style={styles.history}>
          <Text style={styles.name}>{registro.produto} · venda #{registro.venda_id}</Text>
          <Text style={styles.detail}>{registro.quantidade} unidade(s) · {moeda(registro.valor_item ?? registro.valor)}</Text>
          <Text style={styles.detail}>{registro.motivo} · {new Date(registro.data).toLocaleString('pt-BR')}</Text>
        </View>
      ))}

      <Modal animationType="slide" onRequestClose={() => setModalAberto(false)} transparent visible={modalAberto}>
        <View style={styles.backdrop}><View style={styles.modal}>
          <Text style={styles.modalTitle}>Nova devolução · venda #{venda?.id}</Text>
          <Text style={styles.label}>Item da venda</Text>
          <View style={styles.options}>{(venda?.itens ?? []).map((opcao) => (
            <Pressable key={opcao.id} accessibilityRole="button" accessibilityState={{ selected: item?.id === opcao.id }} onPress={() => setItem(opcao)} style={[styles.option, item?.id === opcao.id && styles.optionSelected]}>
              <Text style={[styles.optionText, item?.id === opcao.id && styles.optionTextSelected]}>{opcao.produto}</Text>
            </Pressable>
          ))}</View>
          {item ? <Text style={styles.detail}>Original: {item.quantidade} · {moeda(item.preco_unitario)} por unidade</Text> : null}
          <Text style={styles.label}>Quantidade devolvida</Text>
          <TextInput accessibilityLabel="Quantidade devolvida" keyboardType="decimal-pad" onChangeText={(texto) => setQuantidade(texto.replace(',', '.'))} style={styles.input} value={quantidade} />
          <Text style={styles.label}>Motivo</Text>
          <TextInput accessibilityLabel="Motivo da devolução" multiline onChangeText={setMotivo} placeholder="Descreva o motivo" style={[styles.input, styles.multiline]} value={motivo} />
          {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
          <View style={styles.actions}>
            <View style={styles.action}><ActionButton disabled={salvando} onPress={() => setModalAberto(false)} secondary title="Cancelar" /></View>
            <View style={styles.action}><ActionButton disabled={salvando} onPress={() => void salvar()} title={salvando ? 'Salvando…' : 'Salvar devolução'} /></View>
          </View>
        </View></View>
      </Modal>
    </Screen>
  );
}

function moeda(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 8 },
  history: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 12, padding: Spacing.medium, gap: 5 },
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
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, backgroundColor: Colors.surface },
  optionSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  optionText: { color: Colors.text, fontSize: 13, fontWeight: '600' },
  optionTextSelected: { color: '#FFFFFF' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  action: { flex: 1 },
});
