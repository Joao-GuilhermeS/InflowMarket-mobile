## Identificação da Equipe

Disciplina: Programação para Dispositivos Móveis  
Período: 2026.2  
Projeto: InflowMarket Mobile — Estoque para Feirantes  
Equipe: [número da equipe]

| Nome completo | Matrícula | Turma | Turno | GitHub |
|---|---|---|---|---|
| [preencher] | [preencher] | [preencher] | [preencher] | [@usuário] |

### Descrição do projeto

Feirantes precisam acompanhar os produtos disponíveis e registrar as compras feitas de fornecedores. O InflowMarket Mobile adapta o SaaS InflowMarket para demonstrar esse fluxo em um aplicativo: o responsável cadastra produtos e fornecedores, abre uma entrada de mercadorias, informa seus itens e finaliza a operação para atualizar o estoque. O primeiro recorte foi escolhido para representar uma situação concreta do sistema original com menos telas e regras do que o SaaS completo.

### API REST

**Tecnologias:** Node.js, Express, Supabase JavaScript e PostgreSQL.  
**Execução:** consulte [api/README.md](api/README.md) para instalação, variáveis de ambiente e comandos.  
**Entidades:** `produto`, `fornecedor`, `entrada_mercadoria` e `item_entrada`. A entrada relaciona fornecedor e produtos.  
**Endpoints:** `GET`, `POST`, `PUT` e `DELETE /api/produtos`; `GET`, `POST`, `PUT` e `DELETE /api/fornecedores`; `GET`, `POST`, `PUT` e `DELETE /api/entradas`; `POST /api/entradas/:id/itens`; `POST /api/entradas/:id/finalizar`; `GET /api/health`. As rotas de dados retornam JSON e exigem `Authorization: Bearer <token>`.  
**Validações:** autenticação, UUIDs, campos obrigatórios, tipos, comprimentos de texto, números positivos, vínculos ao tenant e estado aberto da entrada. Erros são devolvidos em JSON com código HTTP.  
**Status HTTP:** `200` consulta/atualização, `201` cadastro, `400` entrada inválida, `401` sessão ausente/inválida, `403` perfil sem permissão, `404` rota ou registro inexistente, `409` conflito, `422` entrada não finalizável e `500` falha inesperada.  
**Persistência:** PostgreSQL no Supabase, usando o token do usuário para manter as políticas RLS do sistema.

**Estado:** API inicial e recursos de produtos, fornecedores e entradas implementados localmente; ainda falta preencher as credenciais de ambiente e iniciar o aplicativo mobile. Consulte o plano em [docs/ADAPTACAO-MOBILE-2026-2.md](docs/ADAPTACAO-MOBILE-2026-2.md).

### Aplicação mobile

Tecnologia prevista: React Native com Expo.  
Protótipo: [adicionar link acessível com pelo menos três telas]. A interface mobile e o protótipo ainda serão produzidos.

### Organização Git

`main`: versão estável/entregável. `develop`: integração do desenvolvimento. `feature/*`: funcionalidades específicas.  
**Contribuições:** o histórico original do InflowMarket foi preservado como origem do código. As alterações desta adaptação começam no commit `b14c7a1` da branch `develop`; os próximos commits registrarão as partes produzidas para a atividade.
