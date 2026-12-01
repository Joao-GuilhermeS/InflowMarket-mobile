import { useCallback, useState } from 'react';
import { Link, useFocusEffect } from 'expo-router';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../../components/action-button';
import { Notice, Screen, SectionTitle } from '../../components/screen';
import { Colors, Spacing } from '../../constants/theme';
import { ApiError } from '../../services/api';
import { listarFornecedores, listarProdutos } from '../../services/catalogo-service';
import { atualizarEntrada, excluirEntrada, listarEntradas, registrarEntrada } from '../../services/entrada-service';

export default function EntradasScreen() {
  const banco = useSQLiteContext();
  const [entradas, setEntradas] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [mensagem, setMensagem] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [entradaAtual, setEntradaAtual] = useState(null);
  const [seletor, setSeletor] = useState(null);
  const [fornecedorAtual, setFornecedorAtual] = useState(null);
  const [produtoAtual, setProdutoAtual] = useState(null);
  const [quantidade, setQuantidade] = useState('');
  const [erroFormulario, setErroFormulario] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [listaEntradas, listaFornecedores, listaProdutos] = await Promise.all([
        listarEntradas(banco),
        listarFornecedores(banco),
        listarProdutos(banco),
      ]);
      setEntradas(listaEntradas);
      setFornecedores(listaFornecedores);
      setProdutos(listaProdutos);
    } catch (falha) {
      setErro(erroTexto(falha));
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  function abrirFormulario() {
    setEntradaAtual(null);
    setFornecedorAtual(null);
    setProdutoAtual(null);
    setQuantidade('');
    setErroFormulario(null);
    setMensagem(null);
    setModalAberto(true);
  }

  function editarEntrada(entrada) {
    setEntradaAtual(entrada);
    setFornecedorAtual(fornecedores.find((fornecedor) => String(fornecedor.id) === String(entrada.fornecedor_id)) ?? null);
    setProdutoAtual(produtos.find((produto) => String(produto.id) === String(entrada.produto_id)) ?? null);
    setQuantidade(String(entrada.quantidade));
    setErroFormulario(null);
    setMensagem(null);
    setModalAberto(true);
  }

  async function salvar() {
    const total = Number(quantidade.replace(',', '.'));
    if (!fornecedorAtual || !produtoAtual) {
      setErroFormulario('Selecione o fornecedor e o produto.');
      return;
    }
    if (!Number.isFinite(total) || total <= 0) {
      setErroFormulario('Informe uma quantidade maior que zero.');
      return;
    }

    setSalvando(true);
    setErroFormulario(null);
    try {
      const dados = {
        fornecedor_id: Number(fornecedorAtual.id),
        produto_id: Number(produtoAtual.id),
        quantidade: total,
      };
      if (entradaAtual) await atualizarEntrada(banco, entradaAtual.id, dados);
      else await registrarEntrada(banco, dados);
      setModalAberto(false);
      setMensagem(entradaAtual ? 'Entrada atualizada e estoque recalculado.' : 'Entrada registrada e estoque atualizado.');
      await carregar();
    } catch (falha) {
      setErroFormulario(erroTexto(falha));
    } finally {
      setSalvando(false);
    }
  }

  function confirmarExclusao(entrada) {
    Alert.alert('Excluir entrada', `Excluir a reposição de ${entrada.produto}? O estoque será recalculado.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => void removerEntrada(entrada) },
    ]);
  }

  async function removerEntrada(entrada) {
    try {
      await excluirEntrada(banco, entrada.id);
      setMensagem('Entrada excluída e estoque recalculado.');
      await carregar();
    } catch (falha) {
      setErro(erroTexto(falha));
    }
  }

  const opcoes = seletor === 'fornecedor' ? fornecedores : produtos;
  const rotuloOpcao = seletor === 'fornecedor' ? 'nome' : 'nome';

  return (
    <Screen title="Entradas" subtitle="Registre compras e reposição de estoque.">
      <View style={styles.toolbar}>
        <SectionTitle>Histórico de reposições</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => void carregar()} style={styles.refresh}>
          <Text style={styles.refreshText}>Atualizar</Text>
        </Pressable>
      </View>
      <ActionButton onPress={abrirFormulario} title="Registrar entrada" />
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {!carregando && !erro && entradas.length === 0 ? (
        <Text style={styles.empty}>Nenhuma reposição registrada.</Text>
      ) : null}
      {!carregando && !erro ? entradas.map((entrada) => (
        <View key={entrada.id} style={styles.card}>
          <Text style={styles.name}>{entrada.produto}</Text>
          <Text style={styles.detail}>Fornecedor: {entrada.fornecedor}</Text>
          <Text style={styles.detail}>Quantidade: {Number(entrada.quantidade).toLocaleString('pt-BR')}</Text>
          <Text style={styles.date}>{new Date(`${entrada.criada_em.replace(' ', 'T')}Z`).toLocaleString('pt-BR')}</Text>
          <View style={styles.actions}>
            <View style={styles.action}><ActionButton onPress={() => editarEntrada(entrada)} secondary title="Editar" /></View>
            <View style={styles.action}><ActionButton onPress={() => confirmarExclusao(entrada)} secondary title="Excluir" /></View>
          </View>
        </View>
      )) : null}

      {!carregando && (fornecedores.length === 0 || produtos.length === 0) ? (
        <View style={styles.guidance}>
          <Text style={styles.detail}>Para registrar uma reposição, cadastre fornecedor e produto.</Text>
          <Link href="/fornecedores" style={styles.link}>Abrir fornecedores</Link>
          <Link href="/(tabs)/produtos" style={styles.link}>Abrir produtos</Link>
        </View>
      ) : null}

      <Modal animationType="slide" onRequestClose={() => setModalAberto(false)} transparent visible={modalAberto}>
        <View style={styles.backdrop}><View style={styles.modal}>
          <Text style={styles.modalTitle}>{entradaAtual ? 'Editar reposição' : 'Nova reposição'}</Text>
          <Text style={styles.label}>Fornecedor *</Text>
          <Pressable accessibilityRole="button" onPress={() => setSeletor('fornecedor')} style={styles.select}>
            <Text style={fornecedorAtual ? styles.selectText : styles.placeholder}>{fornecedorAtual?.nome ?? 'Selecionar fornecedor'}</Text>
          </Pressable>
          <Text style={styles.label}>Produto *</Text>
          <Pressable accessibilityRole="button" onPress={() => setSeletor('produto')} style={styles.select}>
            <Text style={produtoAtual ? styles.selectText : styles.placeholder}>{produtoAtual?.nome ?? 'Selecionar produto'}</Text>
          </Pressable>
          <Text style={styles.label}>Quantidade *</Text>
          <TextInput accessibilityLabel="Quantidade recebida" keyboardType="decimal-pad" onChangeText={setQuantidade} placeholder="Ex.: 12" style={styles.input} value={quantidade} />
          {erroFormulario ? <Text accessibilityRole="alert" style={styles.error}>{erroFormulario}</Text> : null}
          <View style={styles.actions}>
            <View style={styles.action}><ActionButton disabled={salvando} onPress={() => setModalAberto(false)} secondary title="Cancelar" /></View>
            <View style={styles.action}><ActionButton disabled={salvando} onPress={() => void salvar()} title={salvando ? 'Salvando…' : entradaAtual ? 'Atualizar' : 'Salvar'} /></View>
          </View>
        </View></View>
      </Modal>

      <Modal animationType="fade" onRequestClose={() => setSeletor(null)} transparent visible={Boolean(seletor)}>
        <View style={styles.backdrop}><View style={styles.optionModal}>
          <Text style={styles.modalTitle}>{seletor === 'fornecedor' ? 'Escolha o fornecedor' : 'Escolha o produto'}</Text>
          <ScrollView contentContainerStyle={styles.options}>
            {opcoes.map((opcao) => (
              <Pressable key={opcao.id} accessibilityRole="button" onPress={() => {
                if (seletor === 'fornecedor') setFornecedorAtual(opcao);
                else setProdutoAtual(opcao);
                setSeletor(null);
              }} style={styles.option}>
                <Text style={styles.selectText}>{opcao[rotuloOpcao]}</Text>
                {seletor === 'produto' ? <Text style={styles.detail}>Estoque: {opcao.quantidade_estoque} {opcao.unidade}</Text> : null}
              </Pressable>
            ))}
          </ScrollView>
          <ActionButton onPress={() => setSeletor(null)} secondary title="Fechar" />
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
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 7 },
  name: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  detail: { color: Colors.muted, fontSize: 14, lineHeight: 20 },
  date: { color: Colors.muted, fontSize: 12 },
  empty: { color: Colors.muted, padding: Spacing.medium },
  guidance: { backgroundColor: Colors.surface, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: Spacing.medium, gap: 9 },
  link: { color: Colors.primary, fontSize: 14, fontWeight: '700', paddingVertical: 5 },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: '#18323599', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: Spacing.large, paddingBottom: Spacing.xlarge, gap: 10 },
  modalTitle: { color: Colors.text, fontSize: 21, fontWeight: '700' },
  label: { color: Colors.text, fontSize: 14, fontWeight: '600', marginTop: 4 },
  select: { minHeight: 48, justifyContent: 'center', backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13 },
  selectText: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  placeholder: { color: Colors.muted, fontSize: 15 },
  input: { minHeight: 48, backgroundColor: Colors.surface, color: Colors.text, borderColor: Colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, fontSize: 15 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  action: { flex: 1 },
  optionModal: { maxHeight: '80%', backgroundColor: Colors.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: Spacing.large, gap: 12 },
  options: { gap: 8 },
  option: { minHeight: 54, justifyContent: 'center', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9 },
});
