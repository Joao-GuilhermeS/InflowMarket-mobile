import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { Notice, Screen, SectionTitle } from '@/components/screen';
import { useAuth } from '@/context/auth-context';
import { Colors, Spacing } from '@/constants/theme';
import { ApiError } from '@/services/api';
import { atualizarProduto, criarProduto, excluirProduto, listarProdutos } from '@/services/produto-service';
import type { DadosProduto, Produto } from '@/services/produto-service';

export default function ProdutosScreen() {
  const { session } = useAuth();
  const token = session?.access_token ?? '';
  const [revisao, setRevisao] = useState(0);
  const [resultado, setResultado] = useState<{
    chave: string;
    produtos: Produto[];
    erro: string | null;
  }>({ chave: '', produtos: [], erro: null });
  const chave = `${token}:${revisao}`;
  const dadosProntos = resultado.chave === chave;
  const produtos = dadosProntos ? resultado.produtos : [];
  const erro = dadosProntos ? resultado.erro : null;
  const carregando = !dadosProntos;
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [produtoAtual, setProdutoAtual] = useState<Produto | null>(null);
  const [nome, setNome] = useState('');
  const [unidade, setUnidade] = useState('un');
  const [descricao, setDescricao] = useState('');
  const [erroFormulario, setErroFormulario] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!token) return;
    let ativo = true;
    void listarProdutos(token).then((lista) => {
      if (ativo) setResultado({ chave, produtos: lista, erro: null });
    }).catch((error: unknown) => {
      if (ativo) setResultado({ chave, produtos: [], erro: mensagemErro(error) });
    });
    return () => { ativo = false; };
  }, [token, chave]);

  function abrirFormulario(produto?: Produto) {
    setProdutoAtual(produto ?? null);
    setNome(produto?.nome ?? '');
    setUnidade(produto?.unidade ?? 'un');
    setDescricao(produto?.descricao ?? '');
    setErroFormulario(null);
    setMensagem(null);
    setModalAberto(true);
  }

  async function salvar() {
    const dados: DadosProduto = { nome: nome.trim(), unidade: unidade.trim(), descricao: descricao.trim() || null };
    if (!dados.nome || !dados.unidade) {
      setErroFormulario('Preencha o nome e a unidade do produto.');
      return;
    }

    setSalvando(true);
    setErroFormulario(null);
    try {
      if (produtoAtual) await atualizarProduto(token, produtoAtual.id, dados);
      else await criarProduto(token, dados);
      setModalAberto(false);
      setMensagem(produtoAtual ? 'Produto atualizado.' : 'Produto cadastrado.');
      setRevisao((valor) => valor + 1);
    } catch (error) {
      setErroFormulario(mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  function confirmarExclusao(produto: Produto) {
    Alert.alert('Excluir produto', `Deseja excluir ${produto.nome}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => { void remover(produto); } },
    ]);
  }

  async function remover(produto: Produto) {
    setMensagem(null);
    try {
      await excluirProduto(token, produto.id);
      setMensagem('Produto excluído.');
      setRevisao((valor) => valor + 1);
    } catch (error) {
      setResultado((atual) => ({ ...atual, erro: mensagemErro(error) }));
    }
  }

  return (
    <Screen title="Produtos" subtitle="Catálogo e controle de estoque.">
      <View style={styles.toolbar}>
        <SectionTitle>Produtos cadastrados</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => { setMensagem(null); setRevisao((valor) => valor + 1); }} style={styles.refresh}>
          <Text style={styles.refreshText}>Atualizar</Text>
        </Pressable>
      </View>
      <ActionButton onPress={() => abrirFormulario()} title="Adicionar produto" />
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {carregando ? (
        <ActivityIndicator color={Colors.primary} size="large" />
      ) : erro ? (
        <ActionButton onPress={() => setRevisao((valor) => valor + 1)} secondary title="Tentar novamente" />
      ) : produtos.length === 0 ? (
        <View style={styles.empty}><Text style={styles.emptyTitle}>Nenhum produto cadastrado</Text><Text style={styles.muted}>Adicione o primeiro produto para começar o controle de estoque.</Text></View>
      ) : (
        <View style={styles.list}>
          {produtos.map((produto) => (
            <View key={produto.id} style={styles.card}>
              <View style={styles.productHeader}>
                <Text style={styles.productName}>{produto.nome}</Text>
                <Text style={[styles.status, produto.ativo ? styles.active : styles.inactive]}>{produto.ativo ? 'Ativo' : 'Inativo'}</Text>
              </View>
              <Text style={styles.muted}>Estoque: {Number(produto.quantidade_estoque ?? 0).toLocaleString('pt-BR')} {produto.unidade}</Text>
              {produto.descricao ? <Text style={styles.muted}>{produto.descricao}</Text> : null}
              <View style={styles.actions}>
                <View style={styles.action}><ActionButton onPress={() => abrirFormulario(produto)} secondary title="Editar" /></View>
                <View style={styles.action}><ActionButton onPress={() => confirmarExclusao(produto)} secondary title="Excluir" /></View>
              </View>
            </View>
          ))}
        </View>
      )}

      <Modal animationType="slide" onRequestClose={() => setModalAberto(false)} transparent visible={modalAberto}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{produtoAtual ? 'Editar produto' : 'Novo produto'}</Text>
            <Text style={styles.label}>Nome *</Text>
            <TextInput autoFocus onChangeText={setNome} placeholder="Ex.: Tomate italiano" style={styles.input} value={nome} />
            <Text style={styles.label}>Unidade *</Text>
            <TextInput onChangeText={setUnidade} placeholder="un, kg, caixa..." style={styles.input} value={unidade} />
            <Text style={styles.label}>Descrição</Text>
            <TextInput multiline onChangeText={setDescricao} placeholder="Detalhes opcionais" style={[styles.input, styles.description]} value={descricao} />
            {erroFormulario ? <Text accessibilityRole="alert" style={styles.error}>{erroFormulario}</Text> : null}
            <View style={styles.modalActions}>
              <View style={styles.action}><ActionButton disabled={salvando} onPress={() => setModalAberto(false)} secondary title="Cancelar" /></View>
              <View style={styles.action}><ActionButton disabled={salvando} onPress={() => void salvar()} title={salvando ? 'Salvando…' : 'Salvar'} /></View>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function mensagemErro(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return error instanceof Error ? error.message : 'Ocorreu um erro inesperado.';
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  refresh: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  refreshText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },
  list: { gap: 12 },
  card: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 14, padding: Spacing.medium, gap: 9 },
  productHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  productName: { color: Colors.text, fontSize: 17, fontWeight: '700', flex: 1 },
  status: { fontSize: 11, fontWeight: '700', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 4, overflow: 'hidden' },
  active: { color: Colors.success, backgroundColor: '#E6F4EC' },
  inactive: { color: Colors.muted, backgroundColor: Colors.background },
  muted: { color: Colors.muted, fontSize: 13, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 3 },
  action: { flex: 1 },
  empty: { alignItems: 'center', backgroundColor: Colors.surface, borderRadius: 14, padding: Spacing.large, gap: 8 },
  emptyTitle: { color: Colors.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
  modalBackdrop: { flex: 1, backgroundColor: '#18323599', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: Spacing.large, paddingBottom: Spacing.xlarge, gap: 10 },
  modalTitle: { color: Colors.text, fontSize: 22, fontWeight: '700', marginBottom: 4 },
  label: { color: Colors.text, fontSize: 14, fontWeight: '600', marginTop: 4 },
  input: { minHeight: 48, backgroundColor: Colors.surface, color: Colors.text, borderColor: Colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, fontSize: 15 },
  description: { minHeight: 72, paddingTop: 12, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
});
