import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../components/action-button';
import { Notice, Screen, SectionTitle } from '../components/screen';
import { Colors, Spacing } from '../constants/theme';
import { ApiError } from '../services/api';
import { atualizarUsuario, criarUsuario, excluirUsuario, listarUsuarios } from '../services/comercial-service';

const perfis = [
  { valor: 'GERENTE', texto: 'Gerente' },
  { valor: 'VENDEDOR', texto: 'Vendedor' },
];

export default function UsuariosScreen() {
  const banco = useSQLiteContext();
  const [usuarios, setUsuarios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [mensagem, setMensagem] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [atual, setAtual] = useState(null);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [perfil, setPerfil] = useState('VENDEDOR');
  const [ativo, setAtivo] = useState(true);
  const [erroFormulario, setErroFormulario] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setUsuarios(await listarUsuarios(banco));
    } catch (falha) {
      setErro(erroTexto(falha));
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  function abrirFormulario(usuario = null) {
    setAtual(usuario);
    setNome(usuario?.nome ?? '');
    setEmail(usuario?.email ?? '');
    setPerfil(usuario?.perfil ?? 'VENDEDOR');
    setAtivo(usuario?.ativo ?? true);
    setErroFormulario(null);
    setMensagem(null);
    setModalAberto(true);
  }

  async function salvar() {
    const dados = { nome: nome.trim(), email: email.trim() || null, perfil, ativo };
    if (!dados.nome) return setErroFormulario('Informe o nome do integrante.');
    if (dados.email && !/^\S+@\S+\.\S+$/.test(dados.email)) return setErroFormulario('Informe um e-mail válido.');

    setSalvando(true);
    setErroFormulario(null);
    try {
      if (atual) await atualizarUsuario(banco, atual.id, dados);
      else await criarUsuario(banco, dados);
      setModalAberto(false);
      setMensagem(atual ? 'Usuário atualizado.' : 'Usuário cadastrado.');
      await carregar();
    } catch (falha) {
      setErroFormulario(erroTexto(falha));
    } finally {
      setSalvando(false);
    }
  }

  function confirmarExclusao(usuario) {
    Alert.alert('Excluir usuário', `Deseja excluir ${usuario.nome}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => void remover(usuario) },
    ]);
  }

  async function remover(usuario) {
    try {
      await excluirUsuario(banco, usuario.id);
      setMensagem('Usuário excluído.');
      await carregar();
    } catch (falha) {
      setErro(erroTexto(falha));
    }
  }

  return (
    <Screen title="Usuários" subtitle="Cadastro demonstrativo da equipe da loja.">
      <Notice>Esta tela mantém os perfis do InflowMarket, sem autenticação nesta versão acadêmica.</Notice>
      <View style={styles.toolbar}>
        <SectionTitle>Equipe cadastrada</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => void carregar()} style={styles.refresh}>
          <Text style={styles.refreshText}>Atualizar</Text>
        </Pressable>
      </View>
      <ActionButton onPress={() => abrirFormulario()} title="Adicionar integrante" />
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {!carregando && !erro && usuarios.length === 0 ? <Text style={styles.empty}>Nenhum integrante cadastrado.</Text> : null}
      {!carregando && !erro ? usuarios.map((usuario) => (
        <View key={usuario.id} style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.name}>{usuario.nome}</Text>
            <Text style={[styles.badge, usuario.ativo ? styles.active : styles.inactive]}>{usuario.ativo ? usuario.perfil : 'Inativo'}</Text>
          </View>
          {usuario.email ? <Text style={styles.detail}>{usuario.email}</Text> : null}
          <View style={styles.actions}>
            <View style={styles.action}><ActionButton onPress={() => abrirFormulario(usuario)} secondary title="Editar" /></View>
            <View style={styles.action}><ActionButton onPress={() => confirmarExclusao(usuario)} secondary title="Excluir" /></View>
          </View>
        </View>
      )) : null}

      <Modal animationType="slide" onRequestClose={() => setModalAberto(false)} transparent visible={modalAberto}>
        <View style={styles.backdrop}><View style={styles.modal}>
          <Text style={styles.modalTitle}>{atual ? 'Editar integrante' : 'Novo integrante'}</Text>
          <Text style={styles.label}>Nome *</Text>
          <TextInput accessibilityLabel="Nome do integrante" onChangeText={setNome} placeholder="Nome completo" style={styles.input} value={nome} />
          <Text style={styles.label}>E-mail</Text>
          <TextInput accessibilityLabel="E-mail" autoCapitalize="none" keyboardType="email-address" onChangeText={setEmail} placeholder="equipe@exemplo.com" style={styles.input} value={email} />
          <Text style={styles.label}>Perfil</Text>
          <View style={styles.options}>
            {perfis.map((opcao) => <Pressable key={opcao.valor} accessibilityRole="button" accessibilityState={{ selected: perfil === opcao.valor }} onPress={() => setPerfil(opcao.valor)} style={[styles.option, perfil === opcao.valor && styles.selected]}><Text style={[styles.optionText, perfil === opcao.valor && styles.selectedText]}>{opcao.texto}</Text></Pressable>)}
          </View>
          {atual ? <ActionButton onPress={() => setAtivo((valor) => !valor)} secondary title={ativo ? 'Desativar integrante' : 'Reativar integrante'} /> : null}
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  name: { color: Colors.text, fontSize: 17, fontWeight: '700', flex: 1 },
  detail: { color: Colors.muted, fontSize: 14 },
  badge: { borderRadius: 16, paddingHorizontal: 9, paddingVertical: 4, fontSize: 11, fontWeight: '700', overflow: 'hidden' },
  active: { color: Colors.success, backgroundColor: '#E6F4EC' },
  inactive: { color: Colors.muted, backgroundColor: Colors.background },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  action: { flex: 1 },
  empty: { color: Colors.muted, fontSize: 14, padding: Spacing.medium },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: '#18323599', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: Spacing.large, paddingBottom: Spacing.xlarge, gap: 10 },
  modalTitle: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  label: { color: Colors.text, fontSize: 14, fontWeight: '600', marginTop: 3 },
  input: { minHeight: 48, backgroundColor: Colors.surface, color: Colors.text, borderColor: Colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, fontSize: 15 },
  options: { flexDirection: 'row', gap: 10 },
  option: { minHeight: 44, flex: 1, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  selected: { borderColor: Colors.primary, backgroundColor: '#E7F3F1' },
  optionText: { color: Colors.muted, fontSize: 14, fontWeight: '600' },
  selectedText: { color: Colors.primary, fontWeight: '700' },
});
