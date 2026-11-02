# Contas a receber

Rota: `/financeiro`. A ficha do cliente usa `/financeiro?cliente=<id>`, permitindo voltar e compartilhar a consulta. A navegação inclui menu lateral e menu Mais no celular.

## Componentes

- `pages/Financeiro.tsx`: carregamento por loja, carteira, busca, KPIs e histórico geral.
- `features/financeiro/ClientDetail.tsx`: período, atalhos, contas em aberto, quitados, extrato e recibos.
- `PaymentDialog.tsx`: baixa parcial ou integral de um pedido, filtro por data da compra, prévia de saldo e quitação do saldo geral.
- `TransactionList.tsx`, `shared.tsx`: componentes de apresentação reutilizáveis.
- `model.ts`: datas de São Paulo, cálculo em centavos, vencimentos e saldo progressivo.
- `exports.ts`: CSV com proteção contra fórmulas, colunas de créditos/débitos e impressão A5 com conteúdo inserido como texto. Para PDF, selecionar Salvar como PDF no diálogo de impressão.
- `services/FinanceiroService.ts`: consultas paginadas de 500 registros e chamada RPC para gravação.

## Instalação da operação de baixa

A migração `supabase/migrations/20261031211249_contas_receber.sql` foi aplicada em 31/10/2026 ao projeto vinculado `eedbrqevettzscrjnexx` (Management-System-Project). O arquivo local foi sincronizado com a versão registrada pelo Supabase, evitando uma segunda aplicação por divergência de timestamp. Em outros ambientes, aplicar pelo fluxo de migrações do projeto.

A migração adiciona transferência ao enum, comprovante privado na própria linha de pagamento, identificador de repetição e a RPC `registrar_pagamento_financeiro`. Os comprovantes aceitos são PDF, PNG e JPEG até 2 MB; seu conteúdo não é carregado nas consultas de histórico. O acesso respeita a RLS existente da tabela de pagamentos.

A RPC usa SECURITY INVOKER e as permissões atuais: gerentes/desenvolvedores podem registrar; vendedores consultam. Valida loja, usuário, valor, data, limite do saldo e comprovante. Bloqueia os pedidos, aplica FIFO ao saldo geral, grava pagamento, aplicações e auditoria e atualiza pedidos e conta consolidada numa transação. A ação Receber pagamento na linha pré-seleciona o pedido e permite valor parcial ou integral, sem alterar outras compras. No modal, a data da compra filtra os títulos disponíveis, mas a data da transação continua sendo o dia do recebimento. Para quitar todos os títulos, selecione Saldo geral ou Quitar saldo total do cliente. A chave de repetição impede duplicar a mesma tentativa após falha de rede e valida também o pedido de destino (`pagamento.venda_referencia_id`).

## Regras de leitura

Os indicadores da carteira usam todo o histórico da loja, independentemente dos filtros da tabela. Recebido no mês usa pagamentos registrados, incluindo os gerados por vendas à vista, sem somar pedidos novamente. O filtro Em dia inclui vencimentos futuros; Vencendo hoje é separado. O aviso Vence em breve considera os próximos sete dias. Os pedidos são filtrados pela data da compra; os pagamentos e o extrato, pela data da transação.

O saldo progressivo é calculado antes do filtro de período, conservando o saldo anterior. Saldo remanescente representa esse saldo até a data final; o saldo devedor atual permanece visível separadamente.

Vendas à vista antigas foram gravadas sem `pagamento_aplicacao`. A leitura reconhece exclusivamente a referência exata `Pagamento referente à venda <numero>` gerada pelo finalizador existente, validando cliente, tipo de venda e valor; não cria vínculos por proximidade de data ou valor.

O esquema legado não registra quando uma venda/pagamento foi cancelado. Por isso, registros cancelados são excluídos do extrato e não há reconstrução de um saldo anterior ao cancelamento. Devoluções legadas registradas como estorno externo aparecem como informação de valor e não abatem a dívida novamente. Novas devoluções do romaneio usam o rateio explícito `valor_abatido`/`valor_estornado`, reduzindo a dívida somente pela primeira parcela. Ajustes legados podem gerar diferença entre o saldo reconstruído e o consolidado atual; essa limitação é informada na ficha. Recibos internos são gerados a partir dos pagamentos associados ao pedido; o romaneio original também permanece acessível.

O redesign de 01/11/2026 adicionou `StatementPanel.tsx`, agrupamento diário, filtros por tipo/busca, saldo anterior, cards expansíveis e relatório A5. Consulte `romaneios-extratos.md` para o fluxo operacional e sua validação.

## Verificação

- `cd frontend; npm run build`
- `cd frontend; npm run lint` (aviso preexistente em AuthContext sobre Fast Refresh)
- `cd frontend; node --test tests/financeiro.test.mjs`
- `tests/financeiro.browser.js`: função para `playwright-cli run-code`, removendo o prefixo `export default `. Usa servidor local em 3181, autenticação e respostas de API simuladas. Confere busca, filtros, extrato, payload da baixa, quitação e layout de 375 px. Não grava dados reais.

Validado: TypeScript/build, quatro testes de cálculo/data e fluxo de interface com respostas simuladas. Em 31/10/2026, a RPC também foi executada no PostgreSQL remoto, sob o papel `authenticated` e com identidades temporárias, usando `supabase/tests/contas_receber.sql`.

Passaram os cenários de baixa parcial distribuída em duas compras por FIFO, quitação do pedido escolhido, transferência, comprovante, auditoria, atualização da conta consolidada, repetição da mesma chave sem duplicação, rejeição de repetição com dados alterados, rejeição de pagamento acima do saldo, zero, frações de centavo, datas futuras ou anteriores à compra, comprovante inválido, bloqueio de vendedor na gravação, leitura por vendedor e isolamento entre lojas. A permissão de execução anônima está revogada e a função usa SECURITY INVOKER.

Os dados temporários foram revertidos por uma subtransação. Conferência posterior: nenhuma loja ou usuário de teste remanescente; as contagens originais foram preservadas (4 vendas, 2 pagamentos, 0 aplicações e 0 registros de auditoria). Concorrência com sessões simultâneas não foi exercitada; o mecanismo de bloqueio foi revisado e os testes sequenciais de idempotência passaram.

O verificador de segurança permaneceu com os mesmos alertas preexistentes, sem novos alertas atribuídos a esta migração: `tenant_contador` com RLS sem políticas, funções antigas SECURITY DEFINER acessíveis a anon/authenticated e proteção contra senhas vazadas desativada. Esses itens não foram alterados por esta implantação. Referências: [RLS sem políticas](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy), [funções acessíveis anonimamente](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable), [funções acessíveis a autenticados](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable), [proteção de senhas](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

## Baixa parcial direcionada

Migração `20261102023105_baixa_parcial_direcionada.sql` aplicada. A RPC preserva assinatura, SECURITY INVOKER, RLS, bloqueios e atomicidade. Sem pedido informado, permanece FIFO; com pedido informado, aplica exclusivamente nele e rejeita excesso. Para pagar todo o cliente, o modal muda explicitamente para saldo geral.

O teste SQL cobre três títulos de R$ 1.000: baixa de R$ 500 apenas no terceiro, saldos 1.000/1.000/500, vínculo e auditoria, repetição, alteração de destino rejeitada e liquidação geral dos R$ 2.500 restantes na mesma data. Fixtures são revertidas. `frontend/tests/targeted-payment.browser.js` verifica o fluxo com API simulada, inclusive mobile e extrato.
