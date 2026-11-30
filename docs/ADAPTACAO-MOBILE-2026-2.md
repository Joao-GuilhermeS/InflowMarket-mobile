# Adaptação do InflowMarket — Programação para Dispositivos Móveis 2026.2

## Objetivo

Adaptar o InflowMarket para atender separadamente às duas etapas da disciplina, mantendo um recorte pequeno, demonstrável e fácil de explicar. O repositório original fornece o código e seu histórico; as decisões e alterações desta adaptação serão registradas em novos commits a partir deste trabalho.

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

**Recorte funcional inicial:** controle de produtos e reposição de estoque para feirantes.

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

**Progresso inicial:** Express, validação de entrada, resposta JSON, autenticação com sessão Supabase e recursos REST de produtos, fornecedores e entradas foram adicionados localmente. A documentação dos endpoints está em [api/README.md](../api/README.md). A configuração do banco ainda depende das variáveis locais no arquivo `.env`; a interface mobile e o protótipo ainda não foram produzidos.

### Parte 2 — Etapa 2: aplicativo mobile

- Implementar a interface como aplicativo mobile usando React Native (Expo é a opção inicial por reduzir a configuração).
- Reaproveitar a identidade visual e os fluxos úteis do InflowMarket, reconstruindo somente as telas do recorte acadêmico.
- Organizar o cliente em telas, componentes e serviços HTTP.
- Consumir a API da Parte 1 com dados reais; contemplar carregamento, sucesso, lista vazia e erros.
- Demonstrar que os dados persistem após fechar e abrir o aplicativo.

### Parte 3 — integração e demonstração

- Confirmar o percurso tela → requisição HTTP → API → Supabase/PostgreSQL → atualização da tela.
- Preparar README final, links funcionais, branches `main`/`develop` e histórico de contribuições.
- Preparar roteiro de apresentação com até 15 minutos e demonstração em emulador ou dispositivo.

## Decisões pendentes

- Confirmar se o recorte de estoque/reposição atende à preferência do autor ou se deve priorizar outro fluxo do InflowMarket.
- Preencher nome do projeto/equipe, número da equipe, nomes, matrículas, turma, turno e usuários GitHub.
- Definir o link do protótipo e o endereço de execução pública da API, caso a apresentação não use rede local.

## Estado atual

- Repositório clonado localmente; branch atual: `develop`.
- API acadêmica iniciada em `api/` e documentada no README do repositório.
- Remoto `origin`: `https://github.com/Joao-GuilhermeS/InflowMarket-mobile.git`.
- Remoto `inflowmarket-original`: `https://github.com/Joao-GuilhermeS/InflowMarket.git`.
- O remoto de entrega foi consultado e não apresentou branches existentes no momento da consulta.
- Nenhuma alteração da adaptação foi enviada ao GitHub.
