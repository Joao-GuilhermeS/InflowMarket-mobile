# Usuários e permissões do tenant

A rota `/usuarios` fica em Sistema → Usuários & Permissões e segue o tema Ocean com superfícies brancas. O contexto da loja e o perfil do operador permanecem no cabeçalho. A tela inclui métricas, busca por nome/e-mail, filtro de perfil, paginação, tabela e cards no celular.

## Matriz de acesso

| Recurso | Gerente / Desenvolvedor | Vendedor |
| --- | --- | --- |
| Visão geral e financeiro | Administração | Bloqueado |
| Nova venda, Vendas e romaneio | Permitido | Permitido |
| Clientes e Produtos | Administração | Consulta |
| Entradas e Fornecedores | Administração | Bloqueado |
| Usuários & Permissões | Administração da loja | Bloqueado |

O vendedor inicia no PDV. Os menus e as rotas aplicam a mesma função `podeAcessarRota`; digitar uma URL administrativa não carrega o componente nem consulta seus dados. Os botões de alterar cadastros são ocultados. As políticas RLS impedem escritas de clientes e acesso aos dados administrativos mesmo fora da interface. `finalizar_entrada_mercadoria` também valida o perfil antes de executar a operação privilegiada.

## Gestão da equipe

- Cadastro cria uma conta real no Supabase Auth e a vincula ao tenant com senha inicial e perfil Gerente/Vendedor. O login do operador é preservado. A senha tem de 8 a 128 caracteres e passa também pela política do Supabase Auth.
- Edição altera nome e perfil. O e-mail de acesso é exibido como somente leitura para preservar a identidade da conta.
- Redefinição usa nova senha informada no modal; nenhum e-mail é enviado automaticamente. A solicitação autorizada é auditada sem registrar a senha. Entregue a senha por canal privado.
- Ativar/desativar afeta a autorização de dados imediatamente; o endpoint sincroniza o bloqueio de novos logins no Auth. Se a sincronização falhar, a resposta avisa, e a autorização de dados continua bloqueada para contas inativas.
- Excluir é exclusão lógica: remove a conta da equipe e bloqueia acesso. Mantém vínculos de vendas e auditoria. Não há restauração desta ação na tela.
- Não permite desativar/excluir a própria conta, mudar o próprio perfil nem remover o último gerente ativo.
- `versao` impede sobrescrever alterações simultâneas; um lock na linha do tenant serializa mutações e a verificação do último gerente.

## Backend

Migração aplicada: `20261104105434_usuarios_permissoes_tenant.sql`. Acrescenta `excluido_em` e `versao` em `usuario`, revoga mutações diretas de `authenticated`/`anon`, cria RPC exclusiva de `service_role` e políticas restritivas de acesso administrativo. Nenhum perfil DESENVOLVEDOR pode ser criado por este módulo.

Edge Function `gerenciar-equipe` publicada com `verify_jwt=true`. Ela valida o token com Auth, consulta o operador ativo no banco, deriva o tenant do gerente e chama a RPC com identidade verificada. Credenciais administrativas ficam apenas no servidor, nos secrets nativos do Supabase. Não confia em perfil/tenant fornecidos pelo navegador nem em user_metadata. Para o desenvolvedor, é necessário selecionar um tenant no contexto do sistema.

A criação compensa uma falha na gravação do perfil removendo a conta Auth recém-criada. Auth e Postgres são serviços separados; não há transação distribuída. Se uma compensação falhar, o servidor registra o ID para reconciliação. A redefinição revalida autorização/versão sob lock antes de mudar a senha no Auth; falha de senha exige atualizar a lista antes de repetir. A auditoria não contém senhas.

AuthContext revalida o perfil ao receber eventos de sessão, ao voltar à janela e a cada 60 segundos. Consultas são agendadas fora do callback bloqueante do Auth. Respostas antigas não sobrescrevem sessões novas. Contas inativas não recebem autorização mesmo com JWT ainda válido; a verificação no banco não depende do tempo de atualização visual.

## Validação

- `node --test frontend/tests/*.test.mjs`: testes financeiros, configuração e matriz de rotas.
- `frontend/tests/usuarios.browser.js`: API simulada; busca, filtro, cadastro, edição, senha, ativação/desativação, exclusão, proteção da própria conta, cards mobile e rotas/cadastros de vendedor.
- `supabase/tests/usuarios_permissoes.sql`: fixtures com rollback; autorização, isolamento entre tenants, último gerente, versão, auditoria, RPC não exposta, mutação direta negada e sessão inativa sem acesso.
- Regressões SQL `contas_receber.sql` e `romaneio_operacional.sql`: aprovadas com rollback. A antiga expectativa de leitura financeira por vendedor foi atualizada para a matriz deste módulo.
- Login real de gerente e leitura da equipe do tenant aprovados no navegador; vendedor temporário criado pelo módulo entrou no PDV e recebeu bloqueio em `/usuarios`.
- Fluxo real Auth/Edge/DB validado com conta temporária: criação, mudança de perfil, desativação com JWT existente, bloqueio de login, reativação, nova senha e exclusão. Conta e auditoria temporárias foram removidas depois do teste.

O frontend permanece local até commit/push/deploy. As políticas do banco e a Edge Function já estão instaladas no projeto Supabase do InflowMarket.
