# App InflowMarket Mobile

Aplicativo acadêmico em React Native com Expo e JavaScript.

## Preparar o ambiente

1. Inicie a API conforme [api/README.md](../api/README.md).
2. Instale as dependências do aplicativo:

```bash
cd mobile
npm install
```

3. Crie `.env` a partir de `.env.example` e configure a URL da API:

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000
```

Use o IP local do computador no lugar de `10.0.2.2` se executar em um telefone físico.

## Executar

```bash
npx expo start
```

## Persistência e camadas

A visão geral, os produtos, os fornecedores e as entradas usam a API Express; cópias sincronizadas ficam em SQLite local para permanecerem disponíveis após reiniciar o app e permitirem leitura offline. A organização do CRUD é tela (View) → Service → Repository → SQLite. Formulários validam dados e exibem carregamento, sucesso, estado vazio ou erro.

Não existe login na versão acadêmica; por isso não há token para guardar no SecureStore. O SQLite é usado para os cadastros e o histórico estruturado.
