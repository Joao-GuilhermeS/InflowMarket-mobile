# Adaptação do InflowMarket — Programação para Dispositivos Móveis 2026.2

## Objetivo

Adaptar o InflowMarket para atender separadamente às duas etapas da disciplina, preservando suas telas e fluxos e simplificando a estrutura para apresentação. O repositório original fornece o código e seu histórico; as decisões e alterações desta adaptação serão registradas em novos commits a partir deste trabalho.

## Critérios do PDF e decisões de adaptação

**Exigências dos PDFs:** a Etapa 1 exige API Node.js/Express, ao menos duas entidades relacionadas, operações GET, POST, PUT ou PATCH e DELETE, JSON, status HTTP, validação, tratamento de erros e persistência; também pede proposta com público/funcionalidades/entidades, fluxo de navegação e protótipo com pelo menos três telas. A Etapa 2 exige app mobile navegável, consumo real da API (sem dados simulados como integração final), CRUD pela interface, dados persistentes após reiniciar o app, validação, carregamento, sucesso, lista vazia e erros, README e demonstração em emulador/dispositivo em até 15 minutos. Os PDFs não indicam fornecedor específico de banco de dados.

**Decisões do projeto:** mantemos o PostgreSQL/Supabase já usado pelo InflowMarket para reaproveitar persistência e RLS; a Etapa 2 usa React Native com Expo, que atende à tecnologia mobile indicada no enunciado. Mantemos as telas e regras do SaaS, e registramos cada fatia em branch/commit próprios antes de integrar em `develop`.

## Organização do desenvolvimento

### Parte 0 — Base de trabalho

- [x] Clonar `Joao-GuilhermeS/InflowMarket` preservando o histórico original.
- [x] Manter o repositório original como remoto de referência (`inflowmarket-original`).
- [x] Configurar `InflowMarket-mobile` como destino (`origin`).
- [x] Criar a branch de integração `develop` a partir do código original.
- [x] Registrar o plano em um commit próprio na branch `develop` (`b14c7a1`).
- [ ] Registrar API, protótipo e aplicativo em commits próprios e claros.

O histórico anterior é de desenvolvimento do SaaS. Ele será mantido como histórico herdado, e não apresentado como histórico produzido para esta atividade. Os commits da adaptação começam agora.

### Parte 1 — Etapa 1: proposta e API

**Módulo inicial da API:** produtos, fornecedores e reposição de estoque. Esse módulo é a primeira fatia do backend; não reduz o escopo final do aplicativo, que mantém as telas existentes.

Entidades relacionadas do sistema existente:

- `fornecedor` → `entrada_mercadoria`;
- `entrada_mercadoria` → `item_entrada` → `produto`.

Entregas planejadas:

- problema, público, caso de uso e funcionalidades delimitados;
- API REST em Node.js e Express;
- operações HTTP para os recursos escolhidos, JSON, validação e respostas de erro;
- persistência no PostgreSQL/Supabase já usado pelo InflowMarket;
- protótipo com pelo menos três telas e fluxo ligado aos endpoints;
- README da atividade com instruções de execução e documentação da API.

**Progresso da Etapa 1:**

- [x] Problema, público, caso de uso e entidades descritos no README.
- [x] API Express com recursos de produtos, fornecedores e entradas, incluindo GET, POST, PUT, PATCH e DELETE.
- [x] JSON, validação dos campos e respostas de erro documentados.
- [x] Persistência direcionada ao Supabase com o token do usuário e RLS.
- [ ] Configurar o `.env` local e confirmar o fluxo com uma sessão de usuário.
- [ ] Criar protótipo com pelo menos três telas e relacionar as ações aos endpoints.
- [ ] Completar identificação acadêmica e dados da equipe.

A implementação está em [api/](../api/) e sua documentação em [api/README.md](../api/README.md). O app já oferece telas navegáveis, mas o protótipo público da Etapa 1 ainda precisa ser publicado e relacionado aos endpoints.

### Parte 2 — Etapa 2: aplicativo mobile

- [x] Criar o aplicativo mobile em React Native com Expo, conforme a Etapa 2.
- Reimplementar as telas e fluxos do InflowMarket em componentes mobile, mantendo a identidade visual Ocean e as regras de negócio do SaaS.
- Organizar o cliente em telas, componentes e serviços HTTP, com navegação mobile e alvos de toque adequados.
- Consumir a API REST em todas as telas que leem ou alteram dados.
- Expandir a API para cobrir os módulos existentes: dashboard, clientes, produtos, fornecedores, entradas, PDV/vendas, financeiro, usuários e romaneios.
- Contemplar carregamento, sucesso, lista vazia, validação e erros de conexão/API.
- Demonstrar que os dados persistem após fechar e abrir o aplicativo.

**Progresso atual:** o app em `mobile/` contém navegação para os módulos originais, autenticação Supabase com sessão persistente e CRUD de produtos por HTTP. Tipos e lint passaram; ainda falta configurar `.env` para validar ponta a ponta, expandir a API e conectar os demais módulos. O frontend web original permanece como referência visual e funcional.

- [x] Rotas móveis para visão geral, PDV, vendas, produtos, clientes, financeiro, entradas, fornecedores, usuários e romaneios.
- [x] Login e encerramento da sessão com Supabase Auth, armazenamento local e renovação no retorno ao aplicativo.
- [x] CRUD de produtos pela API Express, com atualização da lista, validação e estados de erro/vazio/carregamento.
- [ ] Configurar `.env` da API e do aplicativo e demonstrar o fluxo com usuário real.
- [ ] Expandir os endpoints e operações para os demais módulos do SaaS.

### Parte 3 — integração e demonstração

- Confirmar o percurso tela → requisição HTTP → API → Supabase/PostgreSQL → atualização da tela.
- Preparar README final, links funcionais, branches `main`/`develop` e histórico de contribuições.
- Preparar roteiro de apresentação com até 15 minutos e demonstração em emulador ou dispositivo.

## Decisões pendentes

- Preencher nome do projeto/equipe, número da equipe, nomes, matrículas, turma, turno e usuários GitHub.
- Definir o link do protótipo e o endereço de execução pública da API, caso a apresentação não use rede local.
- Instalar/selecionar Android Studio e SDK se a demonstração for em emulador ou via build nativo local. Expo Go em aparelho físico é outra opção de demonstração.

## Estado atual

- Repositório clonado localmente; branch de trabalho desta fatia: `feature/mobile-auth-products`.
- API acadêmica iniciada em `api/` e documentada no README do repositório.
- O frontend React/Vite original permanece como referência; o app React Native está em `mobile/`.
- Remoto `origin`: `https://github.com/Joao-GuilhermeS/InflowMarket-mobile.git`.
- Remoto `inflowmarket-original`: `https://github.com/Joao-GuilhermeS/InflowMarket.git`.
- O remoto de entrega já possui `main`, `develop` e `feature/api-rest`; a tentativa de enviar os commits seguintes ficou sem resposta.
- As alterações posteriores a `2f92511` permanecem somente locais até uma sincronização concluída com o GitHub.
