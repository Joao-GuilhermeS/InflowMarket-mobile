import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../../components/action-button';
import { Notice, Screen, SectionTitle } from '../../components/screen';
import { Colors, Spacing } from '../../constants/theme';
import { ApiError } from '../../services/api';
import { atualizarFornecedor, criarFornecedor, excluirFornecedor, listarFornecedores } from '../../services/catalogo-service';

export default function FornecedoresScreen() {
  const banco = useSQLiteContext();
  const [fornecedores, setFornecedores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [mensagem, setMensagem] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [atual, setAtual] = useState(null);
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [erroFormulario, setErroFormulario] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setFornecedores(await listarFornecedores(banco));
    } catch (falha) {
      setErro(erroTexto(falha));
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  function abrirFormulario(fornecedor = null) {
    setAtual(fornecedor);
    setNome(fornecedor?.nome ?? '');
    setTelefone(fornecedor?.telefone ?? '');
    setEmail(fornecedor?.email ?? '');
    setErroFormulario(null);
    setModalAberto(true);
  }

  async function salvar() {
    const dados = { nome: nome.trim(), telefone: telefone.trim() || null, email: email.trim() || null };
    if (!dados.nome) return setErroFormulario('Informe o nome do fornecedor.');
    if (dados.email && !/^\S+@\S+\.\S+$/.test(dados.email)) return setErroFormulario('Informe um e-mail válido.');

    setSalvando(true);
    setErroFormulario(null);
    try {
      if (atual) await atualizarFornecedor(banco, atual.id, dados);
      else await criarFornecedor(banco, dados);
      setModalAberto(false);
      setMensagem(atual ? 'Fornecedor atualizado.' : 'Fornecedor cadastrado.');
      await carregar();
    } catch (falha) {
      setErroFormulario(erroTexto(falha));
    } finally {
      setSalvando(false);
    }
  }

  function confirmarExclusao(fornecedor) {
    Alert.alert('Excluir fornecedor', `Deseja excluir ${fornecedor.nome}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => void remover(fornecedor) },
    ]);
  }

  async function remover(fornecedor) {
    try {
      await excluirFornecedor(banco, fornecedor.id);
      setMensagem('Fornecedor excluído.');
      await carregar();
    } catch (falha) {
      setErro(erroTexto(falha));
    }
  }

  return (
    <Screen title="Fornecedores" subtitle="Gerencie parceiros de compra.">
      <View style={styles.toolbar}>
        <SectionTitle>Fornecedores cadastrados</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => void carregar()} style={styles.refresh}>
          <Text style={styles.refreshText}>Atualizar</Text>
        </Pressable>
      </View>
      <ActionButton onPress={() => abrirFormulario()} title="Adicionar fornecedor" />
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {!carregando && !erro && fornecedores.length === 0 ? <Text style={styles.empty}>Nenhum fornecedor cadastrado.</Text> : null}
      {!carregando && !erro ? fornecedores.map((fornecedor) => (
        <View key={fornecedor.id} style={styles.card}>
          <Text style={styles.name}>{fornecedor.nome}</Text>
          {fornecedor.telefone ? <Text style={styles.detail}>Telefone: {fornecedor.telefone}</Text> : null}
          {fornecedor.email ? <Text style={styles.detail}>{fornecedor.email}</Text> : null}
          <View style={styles.actions}>
            <View style={styles.action}><ActionButton onPress={() => abrirFormulario(fornecedor)} secondary title="Editar" /></View>
            <View style={styles.action}><ActionButton onPress={() => confirmarExclusao(fornecedor)} secondary title="Excluir" /></View>
          </View>
        </View>
      )) : null}
      <Modal animationType="slide" onRequestClose={() => setModalAberto(false)} transparent visible={modalAberto}>
        <View style={styles.backdrop}><View style={styles.modal}>
          <Text style={styles.title}>{atual ? 'Editar fornecedor' : 'Novo fornecedor'}</Text>
          <Text style={styles.label}>Nome *</Text>
          <TextInput accessibilityLabel="Nome do fornecedor" onChangeText={setNome} placeholder="Nome do fornecedor" style={styles.input} value={nome} />
          <Text style={styles.label}>Telefone</Text>
          <TextInput accessibilityLabel="Telefone" keyboardType="phone-pad" onChangeText={setTelefone} placeholder="(00) 00000-0000" style={styles.input} value={telefone} />
          <Text style={styles.label}>E-mail</Text>
          <TextInput accessibilityLabel="E-mail" autoCapitalize="none" keyboardType="email-address" onChangeText={setEmail} placeholder="fornecedor@exemplo.com" style={styles.input} value={email} />
          {erroFormulario ? <Text accessibilityRole="alert" style={styles.error}>{erroFormulario}</Text> : null}
          <View style={styles.actions}>
            <View style={styles.action}><ActionButton disabled={salvando} onPress={() => setModalAberto(false)} secondary title="Cancelar" /></View>
            <View style={styles.action}><ActionButton disabled={salvando} onPress={() => void salvar()} title={salvando ? 'Salvando…' : 'Salvar'} /></View>
          </View>
        </View></View>
      </Modal>
    </Screen>
  );
}

function erroTexto(falha) {
  if (falha instanceof ApiError) return falha.message;
  return falha instanceof Error ? falha.message : 'Ocorreu um erro inesperado.';
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  refresh: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  refreshText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 8 },
  name: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  detail: { color: Colors.muted, fontSize: 14 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  action: { flex: 1 },
  empty: { color: Colors.muted, fontSize: 14, padding: Spacing.medium },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: '#18323599', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: Spacing.large, paddingBottom: Spacing.xlarge, gap: 10 },
  title: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  label: { color: Colors.text, fontSize: 14, fontWeight: '600', marginTop: 3 },
  input: { minHeight: 48, backgroundColor: Colors.surface, color: Colors.text, borderColor: Colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, fontSize: 15 },
});
