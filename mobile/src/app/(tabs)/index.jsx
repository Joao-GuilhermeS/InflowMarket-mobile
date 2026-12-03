import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { InfoCard, Screen, SectionTitle } from '../../components/screen';
import { Colors } from '../../constants/theme';
import { listarFornecedores, listarProdutos } from '../../controllers/catalogo-controller';
import { listarEntradas } from '../../controllers/entrada-controller';
import { listarContasReceber, listarVendas } from '../../controllers/comercial-controller';

export default function DashboardScreen() {
  const banco = useSQLiteContext();
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(true);

  const carregarResumo = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [produtos, fornecedores, entradas, vendas, financeiro] = await Promise.all([
        listarProdutos(banco), listarFornecedores(banco), listarEntradas(banco),
        listarVendas(banco), listarContasReceber(banco),
      ]);
      setDados({ produtos, fornecedores, entradas, vendas, financeiro });
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar o resumo.');
    } finally {
      setCarregando(false);
    }
  }, [banco]);

  useFocusEffect(useCallback(() => { void carregarResumo(); }, [carregarResumo]));
  const estoqueBaixo = dados?.produtos.filter((produto) => Number(produto.quantidade_estoque) <= 5).length ?? 0;

  return (
    <Screen title="Visão geral" subtitle="Acompanhe os cadastros e a reposição da loja.">
      <View style={styles.toolbar}>
        <SectionTitle>Resumo do negócio</SectionTitle>
        <Pressable accessibilityRole="button" onPress={() => void carregarResumo()} style={styles.refresh}>
          <Text style={styles.refreshText}>Atualizar</Text>
        </Pressable>
      </View>
      {carregando ? <ActivityIndicator color={Colors.primary} size="large" /> : null}
      {erro ? <Text accessibilityRole="alert" style={styles.error}>{erro}</Text> : null}
      {dados ? <View style={styles.grid}>
        <InfoCard label="Produtos" value={String(dados.produtos.length)} detail="Catálogo cadastrado" />
        <InfoCard label="Fornecedores" value={String(dados.fornecedores.length)} detail="Parceiros de compra" />
        <InfoCard label="Estoque baixo" value={String(estoqueBaixo)} detail="Até 5 unidades" />
        <InfoCard label="Reposições" value={String(dados.entradas.length)} detail="Entradas registradas" />
        <InfoCard label="Vendas" value={String(dados.vendas.length)} detail="Operações registradas" />
        <InfoCard label="A receber" value={moeda(dados.financeiro.total_em_aberto)} detail={`${dados.financeiro.contas.length} contas abertas`} />
      </View> : null}
      {!carregando && !erro && dados?.produtos.length === 0 ? <Text style={styles.hint}>Cadastre um produto para começar a controlar o estoque.</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  refresh: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  refreshText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  hint: { color: Colors.muted, fontSize: 14, lineHeight: 20 },
  error: { color: Colors.danger, fontSize: 14, lineHeight: 20 },
});

function moeda(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
