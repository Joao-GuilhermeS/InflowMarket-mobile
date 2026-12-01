# Adaptação do InflowMarket — Programação para Dispositivos Móveis 2026.2

## Escopo acadêmico

O repositório adapta os módulos e fluxos do InflowMarket para as etapas da disciplina. As instruções acadêmicas são as dos PDFs da atividade; este documento registra como o código será organizado para atendê-las. A adaptação usa JavaScript, React Native/Expo, API REST Node.js/Express e persistência SQLite.

## Etapa 1 — proposta e API REST

A atividade pede uma API Node.js/Express com pelo menos duas entidades relacionadas, operações HTTP de consulta, criação, atualização e exclusão, JSON, status HTTP, validação, tratamento de erros e persistência. Também pede descrição do público, funcionalidades e entidades, fluxo de navegação e protótipo de pelo menos três telas.

A API desta adaptação grava em SQLite local no servidor. Os recursos principais são produtos e fornecedores; entradas relacionam fornecedor e produto e atualizam o estoque. Rotas e execução estão documentadas em [api/README.md](../api/README.md).

## Etapa 2 — aplicativo mobile

A atividade pede aplicativo mobile navegável, consumo da API, operações pela interface, persistência entre reinicializações, validação e estados de carregamento, sucesso, lista vazia e erro, README e demonstração em dispositivo ou emulador.

O app usa React Native com Expo e JavaScript. O módulo Produtos implementa CRUD pela API e mantém cópia local em SQLite usando a separação View → Service → Repository → Database. O SQLite local dá suporte à leitura do catálogo offline. A API usa também SQLite para manter os registros do servidor após reiniciar.

### Conteúdos de persistência aplicados

- SQLite para dados estruturados e consultas relacionais.
- Async/await e try/catch para operações assíncronas e falhas.
- Consultas parametrizadas para operações de escrita e leitura.
- CRUD separado entre telas, serviço, repositório e banco.
- JSON nas requisições e respostas da API.

AsyncStorage e SecureStore ficam disponíveis como conteúdos da disciplina para preferências e informações sensíveis; esta fatia demonstrável não precisa de credenciais ou tokens, então usa SQLite para o catálogo.

## Organização das partes

1. **Base do repositório:** histórico de origem preservado; repositório de entrega e branches preparados.
2. **Etapa 1:** API, entidades relacionadas, validação, persistência e documentação.
3. **Etapa 2:** navegação mobile e CRUD de produtos com API e SQLite local.
4. **Fechamento:** protótipo público, identificação da equipe, revisão do README e roteiro de apresentação.

## Pendências acadêmicas

Preencher número da equipe, integrantes, matrículas, turma, turno e link do protótipo. Confirmar a URL da API para a demonstração e preparar a apresentação dentro do limite indicado no PDF.

## Versionamento

O histórico Git original permanece herdado no repositório, conforme pedido para preservar uma linha de desenvolvimento longa. Cada parte da adaptação deve ser registrada em commits novos nas branches `feature/*` e integrada em `develop`; `main` fica reservada à versão de entrega.
