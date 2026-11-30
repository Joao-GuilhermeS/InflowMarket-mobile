## Identificação da Equipe

Disciplina: Programação para Dispositivos Móveis  
Período: 2026.2  
Projeto: InflowMarket Mobile — Gestão comercial para feirantes
Equipe: [número da equipe]

| Nome completo | Matrícula | Turma | Turno | GitHub |
|---|---|---|---|---|
| [preencher] | [preencher] | [preencher] | [preencher] | [@usuário] |

### Descrição do projeto

Feirantes precisam organizar produtos, clientes, vendas, estoque e cobranças sem depender de controles separados. O InflowMarket centraliza essas operações; a adaptação mobile reaproveita as telas e os fluxos do SaaS para que o responsável acompanhe cadastros, registre vendas e entradas, consulte o financeiro e gere romaneios pelo aplicativo. O SaaS original usa React, Vite, TypeScript e Supabase; esta adaptação acrescenta a API Node.js/Express e implementa o cliente móvel em React Native/Expo conforme os trabalhos da disciplina.

### API REST

**Tecnologias:** Node.js, Express, Supabase JavaScript e PostgreSQL.  
**Execução:** consulte [api/README.md](api/README.md) para instalação, variáveis de ambiente e comandos.  
**Entidades:** `produto`, `fornecedor`, `entrada_mercadoria` e `item_entrada`. A entrada relaciona fornecedor e produtos.  
**Endpoints:** `GET`, `POST`, `PUT`, `PATCH` e `DELETE /api/produtos`; `GET`, `POST`, `PUT`, `PATCH` e `DELETE /api/fornecedores`; `GET`, `POST`, `PUT` e `DELETE /api/entradas`; `POST /api/entradas/:id/itens`; `POST /api/entradas/:id/finalizar`; `GET /api/health`. As rotas de dados retornam JSON e exigem `Authorization: Bearer <token>`.
**Validações:** autenticação, UUIDs, campos obrigatórios, tipos, comprimentos de texto, números positivos, vínculos ao tenant e estado aberto da entrada. Erros são devolvidos em JSON com código HTTP.  
**Status HTTP:** `200` consulta/atualização, `201` cadastro, `400` entrada inválida, `401` sessão ausente/inválida, `403` perfil sem permissão, `404` rota ou registro inexistente, `409` conflito, `422` entrada não finalizável e `500` falha inesperada.  
**Persistência:** PostgreSQL no Supabase, usando o token do usuário para manter as políticas RLS do sistema.

**Estado:** API REST para produtos, fornecedores e entradas implementada localmente. O app Expo tem autenticação Supabase com sessão persistente e CRUD real de produtos pela API; os demais módulos e endpoints ainda serão conectados.
**Execução do aplicativo:** instalação e configuração estão em [mobile/README.md](mobile/README.md).

### Aplicação mobile

Tecnologia: React Native com Expo, conforme a Etapa 2. O app tem telas e navegação para os módulos originais, login persistido e CRUD de produtos integrado pela API.
Protótipo: [adicionar link acessível com pelo menos três telas]. A proposta das telas está no app em `mobile/src/app/`; o link público do protótipo ainda será definido.

### Organização Git

Repositório de entrega: [Joao-GuilhermeS/InflowMarket-mobile](https://github.com/Joao-GuilhermeS/InflowMarket-mobile). `main`: versão estável/entregável. `develop`: integração do desenvolvimento. `feature/*`: funcionalidades específicas.
**Contribuições:** o histórico original do InflowMarket foi preservado como origem do código. As etapas estão registradas em branches e commits próprios: [API inicial](https://github.com/Joao-GuilhermeS/InflowMarket-mobile/commit/7d5dc70), [estrutura React Native](https://github.com/Joao-GuilhermeS/InflowMarket-mobile/commit/5bbbfb3), [PATCH na API](https://github.com/Joao-GuilhermeS/InflowMarket-mobile/commit/e657381) e [autenticação + CRUD de produtos](https://github.com/Joao-GuilhermeS/InflowMarket-mobile/commit/68d9d3e); todas foram integradas em `develop`.

Consulte o [plano de adaptação](docs/ADAPTACAO-MOBILE-2026-2.md) e as instruções da [API](api/README.md).
