# Romaneios e extratos Ocean

Implementação de 01/11/2026, adaptada ao Inflow Market: clientes, produtos, entregas e devoluções comerciais. A composição Ocean com fundos brancos foi preservada.

## Romaneio

A rota existente `/vendas/:id/romaneio` agora exibe dados da empresa e do cliente, endereço, telefone, motorista, responsável, saída, checklist previsto/entregue/pendente, retornos e histórico de observações.

`features/romaneio/model.ts` calcula o estado operacional separadamente da situação financeira da venda: Pendente, Em trânsito, Entregue parcial, Concluído, Devolvido ou Cancelado. `RomaneioDocument.tsx` concentra o documento reutilizável; `OperationDialog.tsx` registra saída, entrega, observação e devolução. Produtos, quantidades e limites são validados novamente no banco; o histórico é imutável para os clientes da API.

O QR Code é gerado localmente com `qrcode` e aponta para a mesma rota autenticada. Ele permite consultar o registro com acesso à loja; não é assinatura digital, validação pública nem prova criptográfica contra adulteração. Compartilhar por e-mail ou WhatsApp abre a composição para o usuário; o sistema não envia mensagens automaticamente.

### Devoluções

A devolução comercial é exclusiva de gerentes e desenvolvedores. A operação registra itens devolvidos, repõe o estoque, cria a movimentação correspondente, abate o saldo da venda e atualiza a conta consolidada. Quantidades já devolvidas, inclusive registros legados, são descontadas do limite disponível. Entregas são limitadas à quantidade original de cada item vendido.

Quando o valor devolvido supera a dívida atual, a diferença corresponde ao estorno de valores já recebidos. O formulário exige confirmação de que esse estorno foi realizado externamente. O sistema não transfere dinheiro.

As colunas `devolucao.valor_abatido` e `valor_estornado` preservam o rateio: o extrato reduz a dívida apenas pelo abatimento, e informa o estorno externo na descrição. Os valores originais da compra e os pagamentos recebidos permanecem no histórico. Registros legados sem rateio mantêm a interpretação anterior de `estorno_externo`.

### Banco e autorização

Migração aplicada: `supabase/migrations/20261101122509_romaneio_operacional.sql`, projeto `eedbrqevettzscrjnexx`. O timestamp local corresponde ao histórico remoto.

`romaneio_evento` tem RLS por loja e permite apenas SELECT ao papel authenticated. A RPC pública `registrar_romaneio_evento` é SECURITY INVOKER e não permite execução anônima. Ela chama a função privada em `inflow_private`, SECURITY DEFINER, que valida sessão, usuário ativo, perfil e acesso à loja antes de gravar. Essa função privada não está no esquema exposto pela API. As escritas são atômicas, serializadas pelo cliente/venda/romaneio e protegidas por chave de repetição. Acesso direto de escrita à tabela de eventos é negado.

## Extrato

`StatementPanel.tsx` concentra período, atalhos (Hoje, Últimos 7 dias, Mês atual, Todo o histórico e Personalizado), busca, tipo de transação e ordenação. `TransactionList.tsx` agrupa por dia e usa tabela em desktop e details/summary expansível no celular.

`statement.ts` calcula abertura, créditos, débitos e saldo remanescente antes da busca e do filtro por tipo. Esses filtros reduzem apenas a listagem; cada linha conserva o saldo real, incluindo eventos ocultos. Os indicadores representam todo o período e a interface informa essa regra.

O extrato representa dívida do cliente: compras aumentam o saldo devedor, pagamentos e abatimentos o reduzem. Na apresentação, créditos são positivos/teal e débitos negativos/Ocean; o cálculo interno mantém o sinal da variação da dívida. Eventos são ordenados pelo instante real, respeitando fusos diferentes.

O CSV usa UTF-8 com BOM, delimitador `;`, números com vírgula decimal, colunas separadas de crédito/débito e proteção contra fórmulas. O PDF é produzido pelo diálogo de impressão do navegador, com opção Salvar como PDF. A exportação de planilha disponível é CSV, sem geração de XLSX.

## Impressão A4

`romaneio.css` define a página nomeada `romaneio`, A4 retrato com margens de 14 mm. Oculta navegação e controles, imprime todos os produtos mesmo quando há filtros ativos na tela, repete o cabeçalho das tabelas e mantém assinaturas e rodapé juntos. O checklist físico usa as quatro colunas solicitadas: produto, prevista (com unidade), entregue e status/check; o detalhamento financeiro por item permanece na tela. A linha do tempo interativa fica na tela; o papel inclui as observações de saída e as anotações de campo em uma seção compacta. Devoluções e saldos de retorno também são impressos.

O relatório financeiro usa documento independente, A4 retrato, sem navegação e com CSS próprio. Os textos do cliente e das transações são inseridos como texto, sem interpolação de HTML. Comprovantes continuam sujeitos à autorização da loja.

## Validação

- Build TypeScript/Vite e lint; permanece o aviso preexistente de Fast Refresh no AuthContext.
- `node --test frontend/tests/financeiro.test.mjs frontend/tests/documents.test.mjs`: nove testes de cálculos, abertura, filtros, ordenação por instante, devolução mista, estados operacionais e CSV.
- `frontend/tests/documents.browser.js`: função para Playwright CLI com respostas simuladas. Confere saída, entrega parcial, devolução, filtros, saldo anterior, exportação CSV, cards de 375 px e PDFs A4, incluindo documento com 36 produtos.
- `supabase/tests/romaneio_operacional.sql`: teste transacional real com usuários e produtos temporários; exercita quantidades, estoque, dívida, estorno, repetição, perfis, isolamento de lojas e proteção contra escrita direta. Todos os registros de teste são revertidos.

Após os testes remotos, as contagens e hashes dos registros originais de venda, produto, pagamento, devolução e conta_cliente permaneceram idênticos. Não restaram eventos operacionais nem usuários/lojas de teste. Os avisos anteriores de segurança do projeto permaneceram sem novos achados para as funções ou tabelas deste módulo.

Os PDFs de QA foram renderizados em PNG com Poppler e revisados visualmente. O romaneio curto e o extrato têm uma página; o romaneio com 36 produtos tem três páginas, conserva o último produto e termina com assinaturas e rodapé juntos. As páginas medem aproximadamente 210 × 297 mm, sem navegação ou controles. Artefatos de teste ficam em `output/playwright/` e não devem ser commitados.
