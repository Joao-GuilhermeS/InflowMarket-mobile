import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../components/action-button';
import { Notice, Screen, SectionTitle } from '../components/screen';
import { Colors, Spacing } from '../constants/theme';
import { ApiError } from '../services/api';
import { atualizarCliente, criarCliente, excluirCliente, listarClientes } from '../services/comercial-service';

export default function ClientesScreen() {
  const banco = useSQLiteContext();
  const [clientes, setClientes] = useState([]);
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
      setClientes(await listarClientes(banco));
    } catch (falha) {
      setErro(erroTexto(falha));
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  function abrirFormulario(cliente = null) {
    setAtual(cliente);
    setNome(cliente?.nome ?? '');
    setTelefone(cliente?.telefone ?? '');
    setEmail(cliente?.email ?? '');
    setErroFormulario(null);
    setMensagem(null);
    setModalAberto(true);
  }

  async function salvar() {
    const dados = { nome: nome.trim(), telefone: telefone.trim() || null, email: email.trim() || null };
    if (!dados.nome) return setErroFormulario('Informe o nome do cliente.');
    if (dados.email && !/^\S+@\S+\.\S+$/.test(dados.email)) return setErroFormulario('Informe um e-mail válido.');

    setSalvando(true);
    setErroFormulario(null);
    try {
      if (atual) await atualizarCliente(banco, atual.id, dados);
      else await criarCliente(banco, dados);
      setModalAberto(false);
      setMensagem(atual ? 'Cliente atualizado.' : 'Cliente cadastrado.');
      await carregar();
    } catch (falha) {
      setErroFormulario(erroTexto(falha));
    } finally {
      setSalvando(false);
    }
  }

  function confirmarExclusao(cliente) {
    Alert.alert('Excluir cliente', `Deseja excluir ${cliente.nome}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => void remover(cliente) },
    ]);
  }

  async function remover(cliente) {
    try {
      await excluirCliente(banco, cliente.id);
      setMensagem('Cliente excluído. As vendas anteriores permanecem no histórico.');
      await carregar();
    } catch (falha) {
      setErro(erroTexto(falha));
    }
  }

  return (
    <Screen title="Clientes" subtitle="Cadastro e relacionamento com clientes.">
      <View style={styles.toolbar}>
        <SectionTitle>Clientes cadastrados</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => void carregar()} style={styles.refresh}>
          <Text style={styles.refreshText}>Atualizar</Text>
        </Pressable>
      </View>
      <ActionButton onPress={() => abrirFormulario()} title="Adicionar cliente" />
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {!carregando && erro ? <ActionButton onPress={() => void carregar()} secondary title="Tentar novamente" /> : null}
      {!carregando && !erro && clientes.length === 0 ? <Text style={styles.empty}>Nenhum cliente cadastrado.</Text> : null}
      {!carregando && !erro ? clientes.map((cliente) => (
        <View key={cliente.id} style={styles.card}>
          <Text style={styles.name}>{cliente.nome}</Text>
          {cliente.telefone ? <Text style={styles.detail}>Telefone: {cliente.telefone}</Text> : null}
          {cliente.email ? <Text style={styles.detail}>{cliente.email}</Text> : null}
          <View style={styles.actions}>
            <View style={styles.action}><ActionButton onPress={() => abrirFormulario(cliente)} secondary title="Editar" /></View>
            <View style={styles.action}><ActionButton onPress={() => confirmarExclusao(cliente)} secondary title="Excluir" /></View>
          </View>
        </View>
      )) : null}

      <Modal animationType="slide" onRequestClose={() => setModalAberto(false)} transparent visible={modalAberto}>
        <View style={styles.backdrop}><View style={styles.modal}>
          <Text style={styles.modalTitle}>{atual ? 'Editar cliente' : 'Novo cliente'}</Text>
          <Text style={styles.label}>Nome *</Text>
          <TextInput accessibilityLabel="Nome do cliente" onChangeText={setNome} placeholder="Nome do cliente" style={styles.input} value={nome} />
          <Text style={styles.label}>Telefone</Text>
          <TextInput accessibilityLabel="Telefone" keyboardType="phone-pad" onChangeText={setTelefone} placeholder="(00) 00000-0000" style={styles.input} value={telefone} />
          <Text style={styles.label}>E-mail</Text>
          <TextInput accessibilityLabel="E-mail" autoCapitalize="none" keyboardType="email-address" onChangeText={setEmail} placeholder="cliente@exemplo.com" style={styles.input} value={email} />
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
  modalTitle: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  label: { color: Colors.text, fontSize: 14, fontWeight: '600', marginTop: 3 },
  input: { minHeight: 48, backgroundColor: Colors.surface, color: Colors.text, borderColor: Colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, fontSize: 15 },
});
