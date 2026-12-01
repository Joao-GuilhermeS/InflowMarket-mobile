import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { Colors } from '../../constants/theme';

const tabs = [
  { name: 'index', title: 'Início', symbol: '⌂' },
  { name: 'produtos', title: 'Produtos', symbol: '▦' },
  { name: 'entradas', title: 'Entradas', symbol: '＋' },
  { name: 'fornecedores', title: 'Fornecedores', symbol: '▤' },
  { name: 'mais', title: 'Mais', symbol: '•••' },
];

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.muted,
      tabBarStyle: { height: 64, paddingTop: 7, paddingBottom: 7, borderTopColor: Colors.border },
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
    }}>
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{
          title: tab.title,
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20, fontWeight: '700' }}>{tab.symbol}</Text>,
        }} />
      ))}
    </Tabs>
  );
}
