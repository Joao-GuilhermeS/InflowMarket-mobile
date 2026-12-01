# App InflowMarket Mobile

Aplicativo acadêmico em React Native com Expo e JavaScript.

## Preparar ambiente

```bash
npm install
```

Crie `.env` com base no exemplo e informe o endereço da API:

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000
```

Use o IP local do computador se executar em um celular físico.

## Executar

```bash
npx expo start
```

## Persistência e organização

A aplicação abre diretamente no conjunto de telas do sistema. O catálogo de produtos é consumido da API Express e mantido localmente com SQLite. A organização usa telas (View), serviços, repositórios e banco local. Não existe fluxo de login nesta versão acadêmica.

Confira o [README do repositório](../README.md) e o [plano da atividade](../docs/ADAPTACAO-MOBILE-2026-2.md).
