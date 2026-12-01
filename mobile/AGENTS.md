# Guia de trabalho do app mobile

O app usa JavaScript, React Native, Expo Router e SQLite. Mantenha telas em `src/app/` e módulos reutilizáveis em `src/components/`, `src/services/`, `src/repositories/` e `src/database/`.

## Comandos

```bash
npm start
npm run lint
```

Antes de concluir uma fatia, execute o lint do Expo e confirme que o bundle do aplicativo abre. Não há etapa de compilação de tipos.

## Persistência

Use `expo-sqlite` para registros relacionais e operações CRUD. Telas chamam serviços; serviços validam e coordenam API e repositórios; repositórios concentram SQL parametrizado; inicialização e esquema ficam em `src/database/`. Não coloque SQL nas telas. Use `async/await` e `try/catch` para operações assíncronas. Escolha AsyncStorage apenas para preferências simples e SecureStore para tokens ou segredos; não adicione essas dependências quando o app não tiver esses dados. Use `JSON.stringify()`/`JSON.parse()` ao serializar objetos em armazenamento chave-valor, não como substituto do SQLite para dados estruturados.

## Navegação

Use Expo Router. Rotas ficam em `src/app/`; arquivos `_layout.jsx` definem os navegadores. Componentes, serviços e utilitários ficam fora de `src/app/`.
