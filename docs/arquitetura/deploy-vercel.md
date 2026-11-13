# Deploy do InflowMarket na Vercel

O frontend é Vite/React. Configure o projeto `inflowmarket` com Root Directory `frontend`, Framework Vite, Build Command `npm run build` e Output Directory `dist`. O `frontend/vercel.json` mantém o fallback das rotas do React Router para `index.html`.

Em Settings → Environment Variables, cadastre para Production e Preview:

- `VITE_SUPABASE_URL`: URL do projeto Supabase do InflowMarket.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: chave pública/publishable do mesmo projeto. Também são aceitos `VITE_SUPABASE_ANON_KEY` e o nome legado `VITE_SUPABASE_KEY`.

Nunca utilize a chave `service_role` ou secret no frontend. O `.env` local não é versionado nem enviado automaticamente à Vercel.

Depois de alterar essas variáveis, faça um novo deploy: o Vite incorpora os valores durante o build. Um deploy já criado não recebe a mudança retroativamente.

## Diagnóstico de 03/11/2026

O site público `https://inflowmarket.vercel.app` retornava HTML e JavaScript, mas o console registrava `Variáveis do Supabase não configuradas.` antes da montagem do React. O corpo da página permanecia vazio. A correção exige configurar as variáveis no ambiente do build e reconstruir o deploy.

O projeto agora valida essa configuração no build para impedir uma publicação bem-sucedida sem conexão configurada. A inicialização também possui fallback visível caso um módulo falhe ao carregar. O tema Ocean com fundo branco permanece.

Validação: `node --test frontend/tests/deployment.test.mjs` e, em `frontend`, `npm run build`. O teste de build sem configuração deve falhar com uma mensagem que nomeia as variáveis ausentes, sem imprimir valores.

## Correção aplicada na Vercel

Em 03/11/2026, foram cadastradas `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY` para Production e Preview, usando o projeto Supabase do InflowMarket. O nome de variável incorreto anterior não é utilizado pela aplicação. Não registrar seus valores nesta documentação.

Deploy de produção concluído: `dpl_AjRCxqgTujqmEfmK5ADa27VdFgEV`, reconstruindo o commit já publicado `e473e0d6c429a9d8378731ae710552b3140a2572`. As alterações locais posteriores não foram enviadas ao GitHub por esta operação.

Também foi publicada uma regra de rewrite no projeto Vercel (regra `7bd34f78-0acb-4905-b362-acf33ca01768`, versão `1637ff62-8dfe-4430-bb43-fe2228431f7a`) para servir `index.html` nas rotas do React Router. Isso corrige o 404 ao atualizar ou abrir links diretamente. O arquivo `frontend/vercel.json` mantém o equivalente no código para os próximos deploys.

Validação no domínio público: inicialização sem erros de JavaScript, tela de login acessível, respostas HTTP 200 para `/login`, `/financeiro` e `/vendas/v1/romaneio` (rotas protegidas encaminham ao login sem sessão), mobile sem transbordamento horizontal. Nenhum login com credenciais de usuário foi executado.
