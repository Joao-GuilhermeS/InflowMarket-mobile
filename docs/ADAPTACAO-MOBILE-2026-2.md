# Adaptação do InflowMarket — Programação para Dispositivos Móveis 2026.2

## Como interpretar os documentos

Os PDFs definem duas etapas distintas: proposta, wireframe e API na Etapa 1; aplicativo mobile integrado à API na Etapa 2. Os documentos `docs/requisitos/` e `docs/regras-negocio/` descrevem o SaaS original. Nesta adaptação, suas telas e fluxo central foram mantidos em uma versão reduzida para apresentação.

Os PDFs exigem um mecanismo de persistência na API e que os dados possam ser consultados após reiniciar o aplicativo, mas não determinam um banco de dados para isso. SQLite foi escolhido por se adequar aos dados relacionais do sistema e ao conteúdo de persistência estudado na disciplina. A referência a AsyncStorage, SecureStore e SQLite abaixo resume o conteúdo da disciplina informado para o desenvolvimento; ela não deve ser interpretada como uma exigência literal dos PDFs.

## Situação das duas atividades

A Etapa 1 e a Etapa 2 são atividades distintas. Os artefatos técnicos da Etapa 1 permanecem neste repositório, embora o autor tenha perdido o prazo e ainda pretenda realizar sua apresentação. A preparação desses materiais não significa que a entrega tenha sido submetida ou avaliada. A Etapa 2 continua como adaptação do projeto mobile integrado à API.

## Escopo do projeto acadêmico

Público: feirantes e pequenos comerciantes que precisam organizar mercadorias, vendas e recebimentos. A pessoa cadastra produtos, fornecedores e clientes; registra reposições; vende produtos com baixa de estoque; acompanha contas a receber; registra pagamentos e cobranças; processa devoluções; ajusta estoque; consulta relatórios e histórico; e abre romaneios. A tela de usuários demonstra perfis de gerente e vendedor, sem autenticação.

Funcionalidades:

- painel com produtos, fornecedores, reposições, estoque baixo, vendas e valores a receber;
- CRUD de produtos, fornecedores, entradas e clientes pela API e pelo aplicativo;
- cadastro demonstrativo de usuários e perfis, sem login;
- entrada de mercadoria que aumenta o estoque e pode ser editada ou excluída;
- PDV que registra produtos, quantidade, cliente e forma de pagamento;
- venda que reduz estoque e cria conta a receber quando feita a prazo;
- consulta e registro de pagamentos, distribuídos entre as contas abertas mais antigas do cliente;
- cobrança com observação e responsável;
- devolução de item com reposição ao estoque e atualização da venda;
- ajuste manual de estoque com motivo e responsável;
- relatórios resumidos e histórico de operações relevantes;
- romaneio de venda com itens para conferência e compartilhamento pelo dispositivo.

## Etapa 1 — proposta, wireframe e API

**Critérios dos PDFs:** definir problema, público, funcionalidades e entidades; implementar API Node.js/Express com entidades relacionadas, GET, POST, PUT ou PATCH e DELETE, JSON, status HTTP, validação, tratamento de erros e persistência; apresentar fluxo e wireframe com pelo menos três telas; organizar `main`/`develop`/`feature/*`.

**Entrega neste repositório:**

- [x] Proposta, público, funcionalidades e entidades descritos no README.
- [x] Entidades relacionadas de estoque, clientes, vendas, itens, pagamentos, cobranças, devoluções e histórico.
- [x] API Express em JavaScript com persistência SQLite no servidor.
- [x] CRUD HTTP em produtos, fornecedores, entradas, clientes e usuários; consulta/criação de vendas; consulta e registro financeiro.
- [x] JSON, validações, status HTTP e middleware de tratamento de erros.
- [x] Transações para entradas, vendas, recebimentos, devoluções e ajustes de estoque.
- [x] Cobranças, histórico de eventos e resumo de relatórios via API.
- [x] Wireframe de cinco telas em [prototipo/index.html](prototipo/index.html), relacionado ao fluxo e endpoints.
- [x] Exemplos e roteiro de execução em [api/README.md](../api/README.md).
- [x] Publicar e sincronizar o repositório de entrega com `main`, `develop` e branches de desenvolvimento.
- [x] Registrar a identificação individual e os dados fornecidos; turma e turno constam como “Não informado”, conforme orientação da pessoa autora.
- [ ] Apresentar a API em funcionamento e a proposta mobile em sala; o prazo da Etapa 1 foi perdido, e a apresentação ainda será realizada pelo autor.

## Etapa 2 — aplicativo mobile

**Critérios dos PDFs:** implementar a navegação e telas planejadas, consumir API via HTTP/JSON, permitir operações pela interface, manter dados após reiniciar, validar formulários, apresentar estados de carregamento/sucesso/vazio/erro, documentar instalação e demonstrar em dispositivo/emulador em até 15 minutos.

**Entrega neste repositório:**

- [x] React Native com Expo e JavaScript.
- [x] Navegação para visão geral, produtos, fornecedores, entradas, clientes, usuários, PDV, vendas, financeiro, cobranças, devoluções, ajustes, relatórios, histórico e romaneios.
- [x] CRUD pela interface para produtos, fornecedores, entradas e clientes.
- [x] Registro e histórico de vendas, baixa de estoque, contas a receber e pagamentos.
- [x] Cobranças com motivo, cliente e responsável registrados.
- [x] Devoluções que reintegram estoque e reduzem o total da venda; estorno financeiro é externo.
- [x] Ajustes manuais que registram variação, justificativa e responsável.
- [x] Relatórios e histórico com cópia local para consulta offline.
- [x] Romaneio detalhado com compartilhamento nativo.
- [x] SQLite no dispositivo para cadastros, movimentos, contas e pagamentos; leitura local quando a API não responde e há dados sincronizados.
- [x] Arquitetura MVC no mobile: View → Controller → Model → SQLite, com SQL parametrizado e cliente HTTP como infraestrutura de integração com a API.
- [x] Controllers mobile coordenam operações da interface, API e persistência; Models concentram validações e acesso SQLite; as telas exibem as mensagens de validação.
- [x] Validação de dados e estados de carregamento, sucesso, lista vazia e falha nas telas principais.
- [x] Aviso global para falha de conexão ou resposta inválida da API, preservando a consulta ao cache local quando disponível.
- [x] README com instalação, configuração e execução da API e aplicativo.
- [ ] Demonstrar em dispositivo/emulador e preparar a apresentação oral.

A disciplina apresenta três opções de persistência local, escolhidas conforme o dado: AsyncStorage para preferências simples e não sensíveis; SecureStore para tokens e segredos; SQLite para cadastros e outros dados relacionais que exigem CRUD e consultas estruturadas. Neste projeto não há login, token ou preferência relevante, então o app usa SQLite para os registros de negócio e não inclui as outras duas bibliotecas sem necessidade. A API também grava em SQLite para atender à Etapa 1. O código usa operações assíncronas e `try/catch`; os repositórios executam CRUD com consultas parametrizadas. `JSON.stringify()` e `JSON.parse()` são apropriados quando objetos precisam ser serializados em armazenamento chave-valor; não substituem as operações relacionais do SQLite. Os serviços sincronizam com a API e usam as cópias locais para leitura sem rede; gravações continuam exigindo conexão com a API.

## Fluxo sugerido para a demonstração

O roteiro cronometrado, os passos de preparação técnica e as frases para explicar a arquitetura estão em [docs/roteiro-apresentacao-15min.md](roteiro-apresentacao-15min.md).

1. Abrir a Visão geral e observar estoque, reposições, vendas e contas em aberto.
2. Cadastrar fornecedor, produto e cliente.
3. Registrar uma entrada e verificar o aumento do estoque.
4. No PDV, adicionar o produto, informar preço e cliente, e concluir uma venda.
5. Conferir a baixa do estoque, abrir a venda e compartilhar o romaneio.
6. Registrar uma venda a prazo e demonstrar um recebimento parcial ou total no Financeiro.
7. Demonstrar uma cobrança, devolução e ajuste; consultar Relatórios e Histórico.
8. Reiniciar o app e consultar os dados mantidos no SQLite.

## Versionamento e contribuições

O histórico herdado do InflowMarket foi mantido para atender à solicitação de preservar uma linha longa de desenvolvimento. Novas etapas são desenvolvidas em branches `feature/*` e integradas a `develop`; `main` fica reservada à entrega estável. A migração JavaScript/SQLite, o fluxo de estoque, vendas/financeiro e operações/histórico foram integrados a `develop` e publicados no repositório GitHub da entrega.

## Pendências acadêmicas

- Executar a demonstração em aparelho/emulador e preparar a fala de até 15 minutos.
