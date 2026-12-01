import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '../../components/action-button';
import { Notice, Screen, SectionTitle } from '../../components/screen';
import { Colors, Spacing } from '../../constants/theme';
import { criarVenda, listarClientes } from '../../services/comercial-service';
import { listarProdutos } from '../../services/catalogo-service';

const formas = ['DINHEIRO', 'PIX', 'CARTAO', 'PRAZO'];

export default function PdvScreen() {
  const banco = useSQLiteContext();
  const [produtos, setProdutos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [cliente, setCliente] = useState(null);
  const [carrinho, setCarrinho] = useState([]);
  const [forma, setForma] = useState('DINHEIRO');
  const [prazo, setPrazo] = useState('7');
  const [modalClientes, setModalClientes] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const [mensagem, setMensagem] = useState(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [listaProdutos, listaClientes] = await Promise.all([listarProdutos(banco), listarClientes(banco)]);
      setProdutos(listaProdutos.filter((produto) => produto.ativo !== false));
      setClientes(listaClientes);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar os dados do PDV.');
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  function adicionarProduto(produto) {
    setCarrinho((atual) => {
      const existente = atual.find((item) => item.produto_id === produto.id);
      if (existente) return atual.map((item) => item.produto_id === produto.id
        ? { ...item, quantidade: item.quantidade + 1 } : item);
      return [...atual, {
        produto_id: produto.id,
        produto: produto.nome,
        unidade: produto.unidade,
        estoque: Number(produto.quantidade_estoque),
        quantidade: 1,
        preco_unitario: '',
      }];
    });
    setMensagem(null);
  }

  function atualizarItem(produtoId, campo, valor) {
    setCarrinho((atual) => atual.map((item) => item.produto_id === produtoId ? { ...item, [campo]: valor } : item));
  }

  function alterarQuantidade(item, delta) {
    const quantidade = item.quantidade + delta;
    if (quantidade <= 0) {
      setCarrinho((atual) => atual.filter((linha) => linha.produto_id !== item.produto_id));
      return;
    }
    atualizarItem(item.produto_id, 'quantidade', quantidade);
  }

  const total = carrinho.reduce((soma, item) => soma + item.quantidade * (Number(item.preco_unitario) || 0), 0);

  async function finalizar() {
    if (!carrinho.length) return setErro('Adicione pelo menos um produto ao carrinho.');
    if (carrinho.some((item) => !Number.isFinite(Number(item.preco_unitario)) || Number(item.preco_unitario) <= 0)) {
      return setErro('Informe um preço maior que zero para cada produto.');
    }
    if (carrinho.some((item) => item.quantidade > item.estoque)) {
      return setErro('A quantidade de um produto supera o estoque disponível.');
    }
    if (forma === 'PRAZO' && !cliente) return setErro('Selecione um cliente para registrar uma venda a prazo.');
    const dias = Number(prazo);
    if (forma === 'PRAZO' && (!Number.isInteger(dias) || dias < 1 || dias > 90)) {
      return setErro('O prazo deve estar entre 1 e 90 dias.');
    }

    setSalvando(true);
    setErro(null);
    try {
      const venda = await criarVenda(banco, {
        cliente_id: cliente?.id ?? null,
        forma_pagamento: forma,
        prazo_dias: forma === 'PRAZO' ? dias : 0,
        itens: carrinho.map((item) => ({
          produto_id: item.produto_id,
          quantidade: item.quantidade,
          preco_unitario: Number(item.preco_unitario),
        })),
      });
      setCarrinho([]);
      setCliente(null);
      setMensagem(`Venda #${venda.id} registrada. Total: ${moeda(venda.total)}.`);
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível finalizar a venda.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Screen title="Nova venda" subtitle="Monte o carrinho e registre a operação.">
      <View style={styles.toolbar}>
        <SectionTitle>Produtos disponíveis</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => void carregar()} style={styles.refresh}>
          <Text style={styles.refreshText}>Atualizar</Text>
        </Pressable>
      </View>
      {mensagem ? <Notice>{mensagem}</Notice> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {!carregando && !erro && produtos.length === 0 ? <Text style={styles.muted}>Cadastre produtos com estoque para começar uma venda.</Text> : null}
      {!carregando && produtos.map((produto) => (
        <Pressable key={produto.id} accessibilityRole="button" onPress={() => adicionarProduto(produto)} style={styles.product}>
          <View style={styles.flex}>
            <Text style={styles.name}>{produto.nome}</Text>
            <Text style={styles.muted}>Estoque: {Number(produto.quantidade_estoque).toLocaleString('pt-BR')} {produto.unidade}</Text>
          </View>
          <Text style={styles.add}>Adicionar</Text>
        </Pressable>
      ))}

      <SectionTitle>Carrinho</SectionTitle>
      {carrinho.length === 0 ? <Text style={styles.muted}>Nenhum produto adicionado.</Text> : carrinho.map((item) => (
        <View key={item.produto_id} style={styles.cartItem}>
          <Text style={styles.name}>{item.produto}</Text>
          <Text style={styles.muted}>Preço unitário</Text>
          <TextInput accessibilityLabel={`Preço de ${item.produto}`} keyboardType="decimal-pad" onChangeText={(valor) => atualizarItem(item.produto_id, 'preco_unitario', valor.replace(',', '.'))} placeholder="0,00" style={styles.input} value={String(item.preco_unitario)} />
          <View style={styles.quantityLine}>
            <Text style={styles.muted}>Subtotal: {moeda(item.quantidade * (Number(item.preco_unitario) || 0))}</Text>
            <View style={styles.quantity}>
              <Pressable accessibilityLabel="Diminuir quantidade" accessibilityRole="button" onPress={() => alterarQuantidade(item, -1)} style={styles.qtyButton}><Text style={styles.qtyText}>−</Text></Pressable>
              <Text style={styles.qtyValue}>{item.quantidade}</Text>
              <Pressable accessibilityLabel="Aumentar quantidade" accessibilityRole="button" onPress={() => alterarQuantidade(item, 1)} style={styles.qtyButton}><Text style={styles.qtyText}>+</Text></Pressable>
            </View>
          </View>
        </View>
      ))}

      <SectionTitle>Pagamento</SectionTitle>
      <Pressable accessibilityRole="button" onPress={() => setModalClientes(true)} style={styles.selector}>
        <Text style={styles.selectorText}>{cliente ? `Cliente: ${cliente.nome}` : 'Selecionar cliente (opcional)'}</Text>
      </Pressable>
      <View style={styles.options}>
        {formas.map((opcao) => (
          <Pressable key={opcao} accessibilityRole="button" accessibilityState={{ selected: forma === opcao }} onPress={() => setForma(opcao)} style={[styles.option, forma === opcao && styles.optionSelected]}>
            <Text style={[styles.optionText, forma === opcao && styles.optionTextSelected]}>{opcao}</Text>
          </Pressable>
        ))}
      </View>
      {forma === 'PRAZO' ? <TextInput accessibilityLabel="Prazo em dias" keyboardType="number-pad" onChangeText={setPrazo} placeholder="Prazo em dias" style={styles.input} value={prazo} /> : null}
      <View style={styles.totalLine}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalValue}>{moeda(total)}</Text></View>
      <ActionButton disabled={salvando || carregando} onPress={() => void finalizar()} title={salvando ? 'Registrando…' : 'Finalizar venda'} />

      <Modal animationType="slide" onRequestClose={() => setModalClientes(false)} transparent visible={modalClientes}>
        <View style={styles.backdrop}><View style={styles.modal}>
          <Text style={styles.modalTitle}>Selecionar cliente</Text>
          <Pressable accessibilityRole="button" onPress={() => { setCliente(null); setModalClientes(false); }} style={styles.clientOption}><Text style={styles.clientName}>Venda sem cliente</Text></Pressable>
          {clientes.map((item) => <Pressable key={item.id} accessibilityRole="button" onPress={() => { setCliente(item); setModalClientes(false); }} style={styles.clientOption}><Text style={styles.clientName}>{item.nome}</Text></Pressable>)}
          <ActionButton onPress={() => setModalClientes(false)} secondary title="Fechar" />
        </View></View>
      </Modal>
    </Screen>
  );
}

function moeda(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  refresh: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  refreshText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },
  product: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 12, padding: Spacing.medium, gap: 10 },
  flex: { flex: 1 },
  name: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  muted: { color: Colors.muted, fontSize: 13, lineHeight: 19 },
  add: { color: Colors.primary, fontWeight: '700', padding: 8 },
  cartItem: { backgroundColor: Colors.surface, borderColor: Colors.border, borderWidth: 1, borderRadius: 12, padding: Spacing.medium, gap: 8 },
  input: { minHeight: 46, backgroundColor: Colors.surface, color: Colors.text, borderColor: Colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, fontSize: 15 },
  quantityLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  quantity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyButton: { minWidth: 42, minHeight: 42, borderRadius: 10, backgroundColor: '#E7F3F1', alignItems: 'center', justifyContent: 'center' },
  qtyText: { color: Colors.primaryDark, fontSize: 22, fontWeight: '700' },
  qtyValue: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  selector: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 13, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, backgroundColor: Colors.surface },
  selectorText: { color: Colors.text, fontSize: 14 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, backgroundColor: Colors.surface },
  optionSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  optionText: { color: Colors.text, fontSize: 13, fontWeight: '600' },
  optionTextSelected: { color: '#FFFFFF' },
  totalLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  totalLabel: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  totalValue: { color: Colors.primaryDark, fontSize: 20, fontWeight: '800' },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: '#18323599', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: Spacing.large, paddingBottom: Spacing.xlarge, gap: 10 },
  modalTitle: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  clientOption: { minHeight: 44, justifyContent: 'center', backgroundColor: Colors.surface, borderRadius: 10, paddingHorizontal: 12 },
  clientName: { color: Colors.text, fontSize: 15 },
});
