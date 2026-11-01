# Tema Ocean

O tema usa Tailwind CSS 4 (`@theme inline`), sem `tailwind.config.js`. A fonte dos tokens é `frontend/src/index.css`; o shell e o PDV consomem os mesmos tokens em `frontend/src/App.css`, assim como o financeiro em `frontend/src/features/financeiro/financeiro.css`.

## Paleta e aplicação

| Papel | Claro | Escuro |
| --- | --- | --- |
| Fundo geral | `#FFFFFF` | `#0B192C` |
| Cards/modais | `#FFFFFF` | `#12243B` |
| Texto principal | `#0F172A` | `#F1F5F9` |
| Texto secundário | `#64748B` | `#A8B9CF` |
| Ação primária | `#0F2C59` com branco | `#38BDF8` com navy |
| Ação secundária | `#0284C7` com `#020617` | `#38BDF8` com navy |
| Links | `#0369A1` | `#7DD3FC` |
| Fundo de seleção | `#E0F2FE` | `#143954` |
| Bordas de superfícies | `#E2E8F0` | `#34506E` |

No padrão claro, fundo geral, sidebar e header são brancos, preservando a composição original. Ocean aparece nos botões, ícones, links e seleções. O estado ativo usa azul suave com marcador cyan. Cabeçalhos de tabelas usam `structural`/`structural-foreground`, com fundo sky muito claro e texto navy. Cards e modais usam `card`, e os botões e o KPI principal usam o par `primary`/`primary-foreground`.

Status em dia/normal usam `info-soft` e `info-foreground` (sky); pendentes usam `warning-soft` e `warning-foreground` (amber); erros e atrasos usam `destructive-soft` e `destructive` (rose); concluídos e quitados usam `success-soft` e `success-foreground` (teal).

As variáveis legadas `--green-*` e as classes emerald do código ativo foram removidas. O antigo `--muted` duplicado foi corrigido: `--muted` representa fundo, `--muted-foreground` representa texto. Não adicionar cores fixas locais para representar esses papéis.

O fundo muted claro usa `#F8FAFC`, garantindo contraste do texto `#64748B`. O texto sobre sky-600 usa `#020617`: branco sobre essa cor não atinge 4,5:1 para texto normal. Use os pares de tokens correspondentes, sem combinar arbitrariamente foregrounds e fundos de papéis diferentes.

## Preferência de tema

`frontend/index.html` aplica o tema antes da renderização. O padrão é sempre claro, com fundos brancos, inclusive quando o sistema operacional prefere escuro. A classe `.dark` contém Ocean Dark para escolha explícita. A preferência persistida opcional usa `localStorage['inflowmarket-theme']` com `light`, `dark` ou `system`; apenas a escolha explícita `system` acompanha `prefers-color-scheme`. Não foi acrescentado um novo controle ao layout.

A ilustração de login recebe uma tonalização Ocean via filtro CSS, preservando o PNG original. As regras de impressão mantêm recibos em fundo branco, inclusive quando a aplicação está em modo escuro. `prefers-reduced-motion` reduz transições e animações.

## Validação

Build TypeScript/Vite e lint executados; permanece apenas o aviso anterior de Fast Refresh no AuthContext. Inspeção em navegador com dados simulados: login, financeiro, PDV, modal de pagamento e modal de cliente. Verificadas variantes claro/escuro e financeiro em 375 px sem overflow horizontal; o controle Mostrar senha e o fechamento de modais com Escape continuam funcionando.

Na validação inicial foram medidos 18 pares semânticos por tema, todos acima de 4,5:1. Após o ajuste para a composição branca, os tokens estruturais e de navegação foram atualizados e a compilação foi novamente verificada. As capturas locais `output/playwright/ocean-*.png` registram a versão inicial com navegação navy e não representam o novo padrão branco. As medições de tokens não constituem auditoria completa de acessibilidade de todas as telas e estados.
