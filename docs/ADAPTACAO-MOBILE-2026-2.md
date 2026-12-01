# Adaptação do InflowMarket — Programação para Dispositivos Móveis 2026.2

## Como interpretar os documentos

Os PDFs determinam o que deve ser entregue nas Etapas 1 e 2. O escopo acadêmico abaixo define a versão reduzida que será demonstrada; os documentos `docs/requisitos/` e `docs/regras-negocio/` descrevem o SaaS original e não tornam obrigatória a implementação de todos os seus recursos nesta disciplina.

## Escopo do projeto acadêmico

Público: feirantes e pequenos comerciantes que precisam controlar produtos e reposições de mercadoria. Caso de uso: o responsável cadastra um fornecedor e um produto, registra a quantidade recebida e consulta o novo estoque no painel e no catálogo.

Funcionalidades da versão acadêmica:

- painel com total de produtos, fornecedores, reposições e produtos com estoque baixo;
- CRUD de produtos pela API e pelo aplicativo;
- CRUD de fornecedores pela API e pelo aplicativo;
- CRUD de entradas de mercadoria pela API e pelo aplicativo, relacionado a fornecedor e produto;
- atualização transacional do estoque ao criar, editar ou excluir uma entrada;
- navegação para as telas remanescentes do InflowMarket original, registradas como módulos fora do escopo demonstrável desta versão.

## Etapa 1 — proposta, wireframe e API

**Critérios do PDF:** definir problema, público, funcionalidades e entidades; implementar API Node.js/Express com pelo menos duas entidades relacionadas, GET, POST, PUT ou PATCH e DELETE, JSON, status HTTP, validação, tratamento de erros e persistência; apresentar fluxo e wireframe com pelo menos três telas; organizar main/develop/features.

**Entrega neste repositório:**

- [x] Proposta e caso de uso no README.
- [x] Entidades relacionadas: fornecedor → entrada → item da entrada → produto.
- [x] API Express para produtos, fornecedores e entradas, com SQLite no servidor.
- [x] GET, POST, PUT e DELETE nos três recursos; JSON, validação e middleware de erro.
- [x] Transação de entrada que altera estoque, e reversão ao editar/excluir a entrada.
- [x] Wireframe de três telas em [docs/prototipo/index.html](prototipo/index.html), com fluxo e associação aos endpoints.
- [x] Instruções de execução e exemplos em [api/README.md](../api/README.md).
- [ ] Preencher dados reais da equipe e publicar/sincronizar o link final do repositório.

## Etapa 2 — aplicativo mobile

**Critérios do PDF:** implementar as telas planejadas, consumir a API via HTTP/JSON, permitir consulta/criação/edição/exclusão pela interface, manter os dados após reiniciar, validar formulários, mostrar carregamento/sucesso/vazio/erro, documentar instalação e demonstrar em dispositivo/emulador em até 15 minutos.

**Entrega neste repositório:**

- [x] React Native com Expo e JavaScript.
- [x] Navegação mobile para a visão geral, produtos, fornecedores e entradas, além das demais telas do produto original.
- [x] Produtos e fornecedores com CRUD via API e formulário móvel.
- [x] Entradas com CRUD via API, seleção de fornecedor/produto e atualização transacional do estoque.
- [x] SQLite no dispositivo para catálogo, fornecedores e histórico de entradas; consulta cache local quando a API não está acessível e há dados sincronizados.
- [x] Organização View → Service → Repository → SQLite; SQL parametrizado.
- [x] Estados de carregamento, sucesso, lista vazia, validação de campos e falha de conexão/API.
- [x] README de instalação e configuração da API e do app.
- [ ] Demonstrar o aplicativo executando em dispositivo/emulador e gravar/preparar o roteiro oral.

A disciplina aborda AsyncStorage para preferências pequenas, SecureStore para tokens e SQLite para dados estruturados. Esta entrega não tem login nem token para guardar; por isso não adiciona armazenamento de segredo sem necessidade. Os cadastros e o histórico são estruturados e ficam em SQLite no dispositivo. A API também persiste em SQLite local para atender à Etapa 1.

## Fluxo da demonstração

1. Abrir Visão geral e observar o resumo obtido da API.
2. Cadastrar um fornecedor.
3. Cadastrar um produto com estoque inicial.
4. Registrar uma entrada, selecionando o fornecedor e o produto.
5. Conferir a confirmação e a quantidade atualizada no catálogo/resumo.
6. Editar e excluir um registro, observando o recálculo do estoque.
7. Reiniciar o app e consultar os registros persistidos.

A API deve estar ativa durante os fluxos de escrita; se ficar indisponível, o app pode apresentar dados previamente sincronizados do SQLite local.

## Versionamento e contribuições

O histórico herdado do InflowMarket foi mantido conforme a solicitação de preservar uma linha longa de desenvolvimento. As atividades novas são commitadas em branches `feature/*` e integradas a `develop`; `main` fica reservada à entrega estável. Commits e nomes de integrantes precisam permanecer identificáveis. A branch `feature/javascript-sqlite` já foi integrada localmente a `develop`; a branch atual de implementação é `feature/core-inventory-flow`. A sincronização das alterações novas com GitHub está pendente de credencial de escrita.

## Pendências acadêmicas

- Número da equipe e dados de cada integrante (nome completo, matrícula, turma, turno e GitHub).
- Conferir o wireframe local e fornecer link público após publicar a branch no GitHub.
- Definir em qual aparelho/emulador será feita a demonstração final.
