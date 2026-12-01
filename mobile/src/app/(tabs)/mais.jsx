import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/screen';
import { Colors } from '../../constants/theme';

const modules = [
  ['Ponto de venda', '/(tabs)/pdv'],
  ['Vendas', '/(tabs)/vendas'],
  ['Clientes', '/clientes'],
  ['Financeiro', '/financeiro'],
  ['Cobranças', '/cobrancas'],
  ['Devoluções', '/devolucoes'],
  ['Ajustes de estoque', '/ajustes-estoque'],
  ['Relatórios', '/relatorios'],
  ['Histórico e auditoria', '/historico'],
  ['Usuários', '/usuarios'],
  ['Romaneios', '/romaneios'],
];

export default function MoreScreen() {
  return (
    <Screen title="Mais módulos" subtitle="Outras áreas do InflowMarket.">
      <View style={styles.list}>
        {modules.map(([label, href]) => (
          <Link key={href} href={href} asChild>
            <Pressable accessibilityRole="link" style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
              <Text style={styles.linkText}>{label}</Text>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
          </Link>
        ))}
      </View>
      <Text style={styles.note}>O cadastro de usuários demonstra os perfis de acesso; esta versão acadêmica não inclui login.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  link: { minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, paddingHorizontal: 16, alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  pressed: { opacity: 0.75 },
  linkText: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  arrow: { color: Colors.muted, fontSize: 24 },
  note: { color: Colors.muted, fontSize: 13, lineHeight: 19 },
});
