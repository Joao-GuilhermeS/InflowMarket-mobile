import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../components/action-button';
import { Notice, Screen, SectionTitle } from '../components/screen';
import { Colors, Spacing } from '../constants/theme';
import { listarContasReceber, listarPagamentos, registrarPagamento } from '../services/comercial-service';

const formas = ['DINHEIRO', 'PIX', 'CARTAO'];

export default function FinanceiroScreen() {
  const banco = useSQLiteContext();
  const [contas, setContas] = useState([]);
  const [pagamentos, setPagamentos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const [mensagem, setMensagem] = useState(null);
  const [contaSelecionada, setContaSelecionada] = useState(null);
  const [valor, setValor] = useState('');
  const [forma, setForma] = useState('PIX');
  const [modalAberto, setModalAberto] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [financeiro, listaPagamentos] = await Promise.all([listarContasReceber(banco), listarPagamentos(banco)]);
      setContas(financeiro.contas);
      setPagamentos(listaPagamentos);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar o financeiro.');
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  function abrirPagamento(conta) {
    setContaSelecionada(conta);
    setValor(String(conta.saldo).replace('.', ','));
    setForma('PIX');
    setErro(null);
    setModalAberto(true);
  }

  async function salvar() {
    const quantia = Number(valor.replace(',', '.'));
    if (!contaSelecionada) return;
    if (!Number.isFinite(quantia) || quantia <= 0) return setErro('Informe um valor maior que zero.');
    if (quantia > Number(contaSelecionada.saldo) + 0.0001) return setErro('O valor supera o saldo desta conta.');
    setSalvando(true);
    setErro(null);
    try {
      await registrarPagamento(banco, {
        cliente_id: contaSelecionada.cliente_id,
        valor: quantia,
        forma,
        observacao: 'Recebimento registrado pelo aplicativo.',
      });
      setModalAberto(false);
      setMensagem('Pagamento registrado e aplicado às contas em aberto do cliente.');
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível registrar o pagamento.');
    } finally {
      setSalvando(false);
    }
  }

  function confirmarPagamento(conta) {
    Alert.alert('Registrar pagamento', `Abrir recebimento de ${conta.cliente}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Continuar', onPress: () => abrirPagamento(conta) },
    ]);
  }

  const totalAberto = contas.reduce((soma, conta) => soma + Number(conta.saldo), 0);

  return (
    <Screen title="Financeiro" subtitle="Contas a receber e pagamentos registrados.">
      <View style={styles.toolbar}>
        <SectionTitle>Contas a receber</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => void carregar()} style={styles.refresh}><Text style={styles.refreshText}>Atualizar</Text></Pressable>
      </View>
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      <View style={styles.totalCard}>
        <Text style={styles.muted}>Total em aberto</Text>
        <Text style={styles.total}>{moeda(totalAberto)}</Text>
      </View>
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {!carregando && !erro && contas.length === 0 ? <Text style={styles.empty}>Não há contas em aberto.</Text> : null}
      {!carregando && !erro ? contas.map((conta) => (
        <View key={conta.venda_id} style={styles.card}>
          <Text style={styles.name}>{conta.cliente}</Text>
          <Text style={styles.detail}>Venda #{conta.venda_id} · vencimento {conta.vence_em || 'não informado'}</Text>
          <Text style={styles.detail}>Total {moeda(conta.total)} · pago {moeda(conta.valor_pago)}</Text>
          <View style={styles.balanceLine}><Text style={styles.balance}>{moeda(conta.saldo)}</Text><Text style={styles.badge}>{conta.status}</Text></View>
          <ActionButton onPress={() => confirmarPagamento(conta)} title="Registrar recebimento" />
        </View>
      )) : null}

      <SectionTitle>Pagamentos registrados</SectionTitle>
      {!carregando && pagamentos.length === 0 ? <Text style={styles.empty}>Nenhum pagamento registrado.</Text> : null}
      {!carregando ? pagamentos.map((pagamento) => (
        <View key={pagamento.id} style={styles.payment}>
          <Text style={styles.name}>{moeda(pagamento.valor)} · {pagamento.forma}</Text>
          <Text style={styles.detail}>{pagamento.cliente || 'Sem cliente'} · {new Date(pagamento.data).toLocaleString('pt-BR')}</Text>
          {pagamento.observacao ? <Text style={styles.detail}>{pagamento.observacao}</Text> : null}
        </View>
      )) : null}

      <Modal animationType="slide" onRequestClose={() => setModalAberto(false)} transparent visible={modalAberto}>
        <View style={styles.backdrop}><View style={styles.modal}>
          <Text style={styles.modalTitle}>Registrar pagamento</Text>
          <Text style={styles.detail}>{contaSelecionada?.cliente} · saldo {moeda(contaSelecionada?.saldo)}</Text>
          <Text style={styles.label}>Valor</Text>
          <TextInput accessibilityLabel="Valor do pagamento" keyboardType="decimal-pad" onChangeText={setValor} placeholder="0,00" style={styles.input} value={valor} />
          <Text style={styles.label}>Forma de pagamento</Text>
          <View style={styles.options}>{formas.map((opcao) => (
            <Pressable key={opcao} accessibilityRole="button" accessibilityState={{ selected: forma === opcao }} onPress={() => setForma(opcao)} style={[styles.option, forma === opcao && styles.optionSelected]}>
              <Text style={[styles.optionText, forma === opcao && styles.optionTextSelected]}>{opcao}</Text>
            </Pressable>
          ))}</View>
          {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
          <View style={styles.actions}>
            <View style={styles.action}><ActionButton disabled={salvando} onPress={() => setModalAberto(false)} secondary title="Cancelar" /></View>
            <View style={styles.action}><ActionButton disabled={salvando} onPress={() => void salvar()} title={salvando ? 'Salvando…' : 'Salvar'} /></View>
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
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  refresh: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  refreshText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },
  totalCard: { backgroundColor: Colors.primaryDark, borderRadius: 14, padding: Spacing.medium, gap: 4 },
  total: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 8 },
  payment: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 12, padding: Spacing.medium, gap: 5 },
  name: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  detail: { color: Colors.muted, fontSize: 13, lineHeight: 18 },
  muted: { color: '#D3E6E4', fontSize: 13 },
  balanceLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  balance: { color: Colors.danger, fontSize: 18, fontWeight: '800' },
  badge: { color: Colors.primaryDark, backgroundColor: '#E7F3F1', borderRadius: 14, paddingHorizontal: 9, paddingVertical: 4, fontSize: 11, fontWeight: '700', overflow: 'hidden' },
  empty: { color: Colors.muted, fontSize: 14, padding: Spacing.medium },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: '#18323599', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: Spacing.large, paddingBottom: Spacing.xlarge, gap: 10 },
  modalTitle: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  label: { color: Colors.text, fontSize: 14, fontWeight: '600', marginTop: 4 },
  input: { minHeight: 48, backgroundColor: Colors.surface, color: Colors.text, borderColor: Colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, fontSize: 15 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, backgroundColor: Colors.surface },
  optionSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  optionText: { color: Colors.text, fontSize: 13, fontWeight: '600' },
  optionTextSelected: { color: '#FFFFFF' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  action: { flex: 1 },
});
