# Guia de trabalho do app mobile

O app usa JavaScript, React Native, Expo Router e SQLite, organizado em MVC. Mantenha as telas em `src/app/` e componentes reutilizáveis em `src/components/` (View); operações e coordenação de fluxos em `src/controllers/` (Controller); validações e acesso aos dados em `src/models/` (Model); infraestrutura HTTP em `src/services/`; e esquema/inicialização SQLite em `src/database/`.

## Comandos

```bash
npm start
npm run lint
```

Antes de concluir uma fatia, execute o lint do Expo e confirme que o bundle do aplicativo abre. Não há etapa de compilação de tipos.

## Persistência

Use `expo-sqlite` para registros relacionais e operações CRUD. As Views chamam Controllers; os Controllers coordenam os fluxos da interface, a API e os Models; os Models validam dados e concentram as consultas SQLite parametrizadas; a inicialização e o esquema ficam em `src/database/`. O cliente HTTP fica em `src/services/` como infraestrutura de integração, sem substituir as responsabilidades MVC. Não coloque SQL nas telas. Use `async/await` e `try/catch` para operações assíncronas. Escolha AsyncStorage apenas para preferências simples e SecureStore para tokens ou segredos; não adicione essas dependências quando o app não tiver esses dados. Use `JSON.stringify()`/`JSON.parse()` ao serializar objetos em armazenamento chave-valor, não como substituto do SQLite para dados estruturados.

## Navegação

Use Expo Router. Rotas e Views ficam em `src/app/`; arquivos `_layout.jsx` definem os navegadores. Controllers, Models, infraestrutura e componentes compartilhados ficam fora de `src/app/`.
