# Aplicativo InflowMarket

Aplicativo acadêmico em React Native com Expo e Expo Router. Esta pasta contém a interface mobile; a API Node.js/Express fica na pasta `../api`.

## Requisitos

- Node.js 22 ou superior.
- Android Studio com emulador, ou um dispositivo com Expo Go.
- API Express configurada e acessível pela rede do dispositivo.

## Executar

```powershell
npm ci
npx expo start
```

Use `a` para abrir no emulador Android ou leia o QR Code com o Expo Go. Em dispositivo físico, configure a URL da API com o endereço IP local do computador.

## Organização

- `src/app/(tabs)/`: abas principais (visão geral, PDV, vendas, produtos e mais).
- `src/app/`: módulos acessados pelo menu Mais.
- `src/components/screen.tsx`: estrutura visual compartilhada das telas.
- `src/constants/theme.ts`: paleta Ocean e espaçamentos.

O template foi reduzido para deixar explícitos os conceitos usados na apresentação. As telas estão sendo ligadas progressivamente aos endpoints da API; esta etapa inicial estabelece a navegação e a identidade visual.
