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

O mobile segue MVC: as telas recebem os dados e mostram estados e mensagens (View); os controllers coordenam as operações iniciadas pela interface, a validação, a API e a persistência local (Controller); os models reúnem validações e operações SQLite parametrizadas (Model). O cliente HTTP em `src/services/api.js` é infraestrutura usada pelos controllers. A API também valida as requisições antes de persistir. Produtos, fornecedores, entradas, clientes, usuários, vendas, itens, contas a receber e pagamentos ficam sincronizados no banco local. Em cada leitura, o app tenta a API e usa a cópia local quando a rede falha. Um aviso no topo das telas informa quando há falha de conexão ou resposta inválida; as operações de escrita exigem a API ativa e, após a confirmação, atualizam o SQLite local.

O fluxo MVC do app é **View → Controller → Model → SQLite**. A integração com a API REST é coordenada pelos controllers por meio do cliente HTTP. O `expo-sqlite` mantém os registros após o encerramento do app. A API Express também persiste no SQLite do servidor para cumprir a parte de API REST do trabalho. Não há autenticação na versão acadêmica; portanto, SecureStore não é necessário. AsyncStorage também foi omitido porque os dados implementados são relacionais e ficam no SQLite.

O aplicativo exibe carregamento, erro, lista vazia, validação e confirmação nas operações principais. A tela de romaneio prepara o resumo dos itens para compartilhar usando o recurso nativo do dispositivo. Cobranças, devoluções, ajustes de estoque e eventos relevantes também são registrados e consultáveis no app.
