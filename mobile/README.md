# Aplicativo InflowMarket

Aplicativo acadêmico em React Native com Expo e Expo Router. Esta pasta contém a interface mobile; a API Node.js/Express fica na pasta `../api`.

## Requisitos

- Node.js 22 ou superior.
- Android Studio com emulador, ou um dispositivo com Expo Go.
- API Express configurada e acessível pela rede do dispositivo.

## Executar

```powershell
npm ci
Copy-Item .env.example .env
npx expo start
```

Preencha `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os mesmos valores públicos do projeto usados pela API. Não use chave `service_role` ou `secret` no aplicativo.

O endereço `http://10.0.2.2:3000` do exemplo conecta ao servidor local a partir do emulador Android. Em dispositivo físico, use o IP local do computador na rede Wi-Fi. Inicie a API em outro terminal com `cd ../api; npm run dev`.

Use `a` para abrir no emulador Android ou leia o QR Code com o Expo Go. O login usa Supabase Auth e mantém a sessão no dispositivo; o catálogo de produtos é lido e alterado pela API Express.

## Organização

- `src/app/(tabs)/`: abas principais (visão geral, PDV, vendas, produtos e mais).
- `src/app/`: módulos acessados pelo menu Mais.
- `src/components/screen.tsx`: estrutura visual compartilhada das telas.
- `src/constants/theme.ts`: paleta Ocean e espaçamentos.

O código mantém a autenticação e o acesso a produtos em módulos separados. Os outros módulos e endpoints serão conectados progressivamente, preservando as telas e regras do sistema original.
