# InflowMarket Mobile — Trabalho de Extensão

Aplicativo de gestão para feirantes, adaptado para Programação para Dispositivos Móveis. O app reaproveita os módulos do InflowMarket e usa **React Native com Expo**, **JavaScript**, **API REST em Node.js/Express** e **SQLite**.

## Persistência

O aplicativo usa SQLite local com Expo para manter o catálogo disponível após fechar e abrir o app. A API grava os dados em um arquivo SQLite próprio. Assim, o fluxo dos produtos pode sincronizar com a API e consultar o cache local quando estiver sem conexão. As consultas usam parâmetros e a implementação separa telas, serviços, repositórios e banco.

## Executar

### API

```bash
cd api
npm install
npm run dev
```

### Aplicativo

```bash
cd mobile
npm install
```

Crie `mobile/.env` usando `mobile/.env.example` e ajuste `EXPO_PUBLIC_API_URL` para o endereço da API acessível pelo dispositivo. Em Android Emulator, use `http://10.0.2.2:3000`; em celular físico, use o IP local do computador.

```bash
npx expo start
```

## Módulo demonstrável

Produtos: listar, cadastrar, editar e excluir pela interface; os dados vêm da API Express e ficam em cache local SQLite. A API também oferece cadastro de fornecedores e registro de entradas relacionadas a fornecedor e produto.

## Organização da entrega

- `api/`: servidor Express, rotas, validação e banco SQLite do servidor.
- `mobile/src/app/`: telas e navegação do aplicativo.
- `mobile/src/services/`: chamadas HTTP e regras de sincronização.
- `mobile/src/repositories/`: acesso aos dados locais com consultas parametrizadas.
- `mobile/src/database/`: criação da estrutura SQLite do aplicativo.
- `docs/ADAPTACAO-MOBILE-2026-2.md`: etapas, critérios e progresso.

## Histórico

O histórico herdado do InflowMarket foi preservado como o usuário solicitou. As alterações para a atividade são desenvolvidas e registradas em commits novos no repositório `Joao-GuilhermeS/InflowMarket-mobile`, usando as branches de trabalho e integração já existentes.
