# Roteiro da apresentação — InflowMarket Mobile

Apresentação planejada para até 15 minutos. O roteiro mostra o problema, as escolhas da disciplina e um fluxo único do estoque ao recebimento. Não afirmar que houve implantação ou avaliação em campo sem que isso tenha ocorrido.

## Cronograma

| Tempo | Parte | O que mostrar ou explicar |
|---|---|---|
| 0:00–1:00 | Problema e público | Feirantes e pequenos comerciantes controlam mercadorias, vendas e recebimentos. Apresentar a proposta do InflowMarket Mobile e seu benefício esperado. |
| 1:00–2:00 | Escopo | Mostrar as entidades relacionadas: produtos, fornecedores, entradas, clientes, vendas, itens, pagamentos e contas a receber. Explicar que usuários são demonstrativos e que a versão acadêmica não possui login nem multi-tenancy. |
| 2:00–3:00 | Tecnologias | React Native com Expo e JavaScript; API Node.js/Express; SQLite no servidor e no dispositivo. Apontar View → Controller → Model → SQLite; explicar que o cliente HTTP integra o app à API e que dados estruturados ficam em SQLite. |
| 3:00–4:00 | Protótipo e API | Abrir o wireframe e relacionar visão geral, produtos, entrada, PDV e financeiro aos endpoints REST. Mostrar rapidamente o padrão JSON e os status HTTP documentados. |
| 4:00–6:00 | Cadastros e estoque | Cadastrar ou localizar fornecedor, produto e cliente. Registrar uma entrada e conferir o aumento do estoque no catálogo e no painel. |
| 6:00–8:00 | Venda à vista | No PDV, selecionar produto, informar quantidade e preço, escolher PIX ou dinheiro e concluir. Mostrar a baixa do estoque e a venda no histórico. |
| 8:00–10:00 | Venda a prazo | Registrar uma venda para um cliente, abrir Financeiro, mostrar a conta a receber e lançar um pagamento parcial. Explicar a aplicação FIFO às vendas mais antigas. |
| 10:00–11:00 | Romaneio e cobrança | Abrir o romaneio da venda e compartilhar o resumo. Registrar uma cobrança com observação e responsável. |
| 11:00–12:00 | Devolução e ajuste | Registrar a devolução de um item e observar a reposição ao estoque. Mostrar um ajuste manual com motivo e sua entrada no histórico. |
| 12:00–13:00 | Relatórios e persistência | Mostrar os indicadores e eventos. Fechar e reabrir o app, consultar os registros mantidos no SQLite do dispositivo. |
| 13:00–14:00 | Organização e critérios | Mostrar README, branches `main`/`develop`/`feature/*`, commits e como a API trata validação, erros e persistência. |
| 14:00–15:00 | Fechamento | Resumir o fluxo demonstrado, reconhecer limitações acadêmicas e responder uma pergunta breve. |

## Preparação técnica

1. Instalar Node.js 22.13 ou superior e dependências da API e do app.
2. Configurar `mobile/.env` com `EXPO_PUBLIC_API_URL`. No emulador Android, usar `http://10.0.2.2:3000`; em aparelho físico, usar o IP local do computador.
3. Iniciar a API com `cd api` e `npm run dev`.
4. Iniciar o app com `cd mobile` e `npx expo start`; abrir no emulador ou no Expo Go.
5. Conferir antes da apresentação que o aparelho alcança a API, que existe estoque suficiente para a venda e que o compartilhamento nativo do romaneio abre.
6. Usar cadastros de demonstração preparados previamente para não gastar tempo digitando dados longos. Não limpar o banco entre a venda e a etapa de persistência.

## Frases curtas para explicar a arquitetura

- “A View chama o Controller; o Controller coordena a operação com a API e o Model; o Model valida e executa SQL parametrizado; SQLite mantém os dados estruturados no dispositivo.”
- “A API também usa SQLite para persistência do servidor. O app sincroniza com ela e mantém cópias locais para leitura após reiniciar e quando a rede cai.”
- “AsyncStorage e SecureStore não foram adicionados: esta versão não tem preferências simples relevantes nem tokens de autenticação.”
- “O aplicativo registra pagamentos, mas não processa transferências. Devoluções financeiras são feitas externamente e registradas no sistema.”

## Se a demonstração atrasar

Priorizar, nesta ordem: entrada de mercadoria, venda com baixa de estoque, venda a prazo e pagamento parcial, persistência após reabrir. Demonstrar cobrança, devolução, ajuste, relatório e histórico resumidamente. Preservar alguns minutos para explicar a API e responder perguntas.
