import { View, StyleSheet } from 'react-native';

import { InfoCard, Notice, Screen, SectionTitle } from '@/components/screen';
import { Colors } from '@/constants/theme';

export default function DashboardScreen() {
  return (
    <Screen title="Visão geral" subtitle="Acompanhe a operação da sua loja.">
      <Notice>Esta é a primeira etapa da interface mobile. Os indicadores serão carregados da API Express nas próximas etapas.</Notice>
      <SectionTitle>Resumo do negócio</SectionTitle>
      <View style={styles.grid}>
        <InfoCard label="Vendas de hoje" value="—" detail="Aguardando conexão com a API" />
        <InfoCard label="Produtos ativos" value="—" detail="Aguardando conexão com a API" />
        <InfoCard label="Estoque baixo" value="—" detail="Aguardando conexão com a API" />
        <InfoCard label="A receber" value="—" detail="Aguardando conexão com a API" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
