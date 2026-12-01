# Guia de trabalho do app mobile

O app usa JavaScript, React Native, Expo Router e SQLite. Mantenha telas em `src/app/` e módulos reutilizáveis em `src/components/`, `src/services/`, `src/repositories/` e `src/database/`.

## Comandos

```bash
npm start
npm run lint
```

Antes de concluir uma fatia, execute o lint do Expo e confirme que o bundle do aplicativo abre. Não há etapa de compilação de tipos.

## Persistência

Use `expo-sqlite` no app. Telas chamam serviços; serviços coordenam API e repositórios; repositórios concentram SQL parametrizado. Inicialização e esquema ficam em `src/database/`. Não coloque SQL nas telas.

## Navegação

Use Expo Router. Rotas ficam em `src/app/`; arquivos `_layout.jsx` definem os navegadores. Componentes, serviços e utilitários ficam fora de `src/app/`.
