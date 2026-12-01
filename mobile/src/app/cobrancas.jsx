import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../components/action-button';
import { Notice, Screen, SectionTitle } from '../components/screen';
import { Colors, Spacing } from '../constants/theme';
import { listarContasReceber } from '../services/comercial-service';
import { criarCobranca, listarCobrancas } from '../services/operacoes-service';

export default function CobrancasScreen() {
  const banco = useSQLiteContext();
  const [contas, setContas] = useState([]);
  const [cobrancas, setCobrancas] = useState([]);
  const [conta, setConta] = useState(null);
  const [responsavel, setResponsavel] = useState('Gerente');
  const [observacao, setObservacao] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const [mensagem, setMensagem] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [financeiro, historico] = await Promise.all([listarContasReceber(banco), listarCobrancas(banco)]);
      setContas(financeiro.contas);
      setCobrancas(historico);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar as cobranças.');
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  async function salvar() {
    if (!conta) return;
    if (!responsavel.trim()) return setErro('Informe quem realizou a cobrança.');
    if (!observacao.trim()) return setErro('Registre uma observação sobre a cobrança.');
    setSalvando(true);
    setErro(null);
    try {
      await criarCobranca(banco, {
        cliente_id: conta.cliente_id,
        venda_id: conta.venda_id,
        responsavel: responsavel.trim(),
        observacao: observacao.trim(),
      });
      setModalAberto(false);
      setMensagem(`Cobrança de ${conta.cliente} registrada.`);
      setObservacao('');
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível registrar a cobrança.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Screen title="Cobranças" subtitle="Registre contatos sobre valores em aberto.">
      <SectionTitle>Clientes com saldo em aberto</SectionTitle>
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {!carregando && !erro && contas.length === 0 ? <Text style={styles.empty}>Nenhum cliente possui cobrança em aberto.</Text> : null}
      {!carregando && contas.map((item) => (
        <View key={item.venda_id} style={styles.card}>
          <Text style={styles.name}>{item.cliente}</Text>
          <Text style={styles.detail}>Venda #{item.venda_id} · {item.status}</Text>
          <Text style={styles.balance}>Saldo {moeda(item.saldo)}</Text>
          <ActionButton onPress={() => { setConta(item); setErro(null); setModalAberto(true); }} title="Registrar cobrança" />
        </View>
      ))}

      <SectionTitle>Histórico de cobranças</SectionTitle>
      {!carregando && cobrancas.length === 0 ? <Text style={styles.empty}>Nenhuma cobrança registrada.</Text> : null}
      {!carregando && cobrancas.map((item) => (
        <View key={item.id} style={styles.history}>
          <Text style={styles.name}>{item.cliente} · venda #{item.venda_id ?? 'geral'}</Text>
          <Text style={styles.detail}>{item.observacao}</Text>
          <Text style={styles.detail}>{item.responsavel} · {new Date(item.data).toLocaleString('pt-BR')}</Text>
        </View>
      ))}

      <Modal animationType="slide" onRequestClose={() => setModalAberto(false)} transparent visible={modalAberto}>
        <View style={styles.backdrop}><View style={styles.modal}>
          <Text style={styles.modalTitle}>Registrar cobrança</Text>
          <Text style={styles.detail}>{conta?.cliente} · saldo {moeda(conta?.saldo)}</Text>
          <Text style={styles.label}>Responsável</Text>
          <TextInput accessibilityLabel="Responsável pela cobrança" onChangeText={setResponsavel} style={styles.input} value={responsavel} />
          <Text style={styles.label}>Observação *</Text>
          <TextInput accessibilityLabel="Observação da cobrança" multiline onChangeText={setObservacao} placeholder="Ex.: mensagem enviada ao cliente" style={[styles.input, styles.multiline]} value={observacao} />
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
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 8 },
  history: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 12, padding: Spacing.medium, gap: 5 },
  name: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  detail: { color: Colors.muted, fontSize: 13, lineHeight: 18 },
  balance: { color: Colors.danger, fontSize: 17, fontWeight: '800' },
  empty: { color: Colors.muted, fontSize: 14, padding: Spacing.medium },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: '#18323599', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: Spacing.large, paddingBottom: Spacing.xlarge, gap: 10 },
  modalTitle: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  label: { color: Colors.text, fontSize: 14, fontWeight: '600', marginTop: 4 },
  input: { minHeight: 48, backgroundColor: Colors.surface, color: Colors.text, borderColor: Colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, fontSize: 15 },
  multiline: { minHeight: 80, paddingTop: 12, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  action: { flex: 1 },
});
