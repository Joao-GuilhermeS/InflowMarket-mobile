import { SQLiteProvider } from 'expo-sqlite';
import { Stack } from 'expo-router';
import { inicializarBanco } from '../database/inicializar';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="inflowmarket.db" onInit={inicializarBanco}>
      <Stack screenOptions={{ headerShown: false }} />
    </SQLiteProvider>
  );
}
