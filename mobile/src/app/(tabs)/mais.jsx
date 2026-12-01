import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/screen';
import { Colors } from '../../constants/theme';

const modules = [
  ['Clientes', '/clientes'],
  ['Financeiro', '/financeiro'],
  ['Entradas de mercadoria', '/entradas'],
  ['Fornecedores', '/fornecedores'],
  ['Usuários e permissões', '/usuarios'],
  ['Romaneios', '/romaneios'],
];

export default function MoreScreen() {
  return (
    <Screen title="Mais módulos" subtitle="Acesse as demais áreas do InflowMarket.">
      <View style={styles.list}>
        {modules.map(([label, href]) => (
          <Link key={href} href={href} asChild>
            <Pressable style={styles.link}>
              <Text style={styles.linkText}>{label}</Text>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  link: { minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, paddingHorizontal: 16, alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  linkText: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  arrow: { color: Colors.muted, fontSize: 24 },
});
