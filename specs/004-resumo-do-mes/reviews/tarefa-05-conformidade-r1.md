# Parecer de Conformidade — Tarefa 5

**Veredito:** APROVADO

Resumo do `npm test`, rodado pelo PowerShell em `apps/web`: `Test Files  24 passed (24)` e `Tests  377 passed (377)`. `npm run lint` (oxlint) saiu sem apontamentos. `npx tsc -b` saiu com código 0. A linha "Not implemented: navigation to another Document" é ruído do jsdom e não derrubou nenhum teste.

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA5, tela: o gratuito clica em ‹ e vê o convite para assinar o premium, com link para `/assinatura` | atendido | Convite com `Link to="/assinatura"` em `SummaryPage.tsx` (bloco `isInvite`, escolhido por `ApiError` com status 403). Provado em `SummaryPage.test.tsx`, teste "gratuito: ‹ mostra o convite com link para /assinatura e nenhum dado". |
| CA5, nenhum dado do mês bloqueado aparece | atendido | O mesmo teste afirma que não há `summary-total` e que não há nenhuma `list`. Também afirma que não há `alert`, ou seja, o convite não passa por tela de erro. O hook devolve `data` indefinido quando há erro (`useSummary.ts`). |
| CA5, API devolve 403 sem dado | fora desta tarefa | Já provado nas tarefas 2 e 3. |
| CA6, o premium volta ao mês anterior e vê o resumo no mesmo formato | atendido | O teste "premium: ‹ mostra o resumo do mês anterior" confere o título "novembro de 2026", o total R$ 999,00 e a chamada `/summary?month=2026-11`. `getSummary(month)` monta a query em `summaryApi.ts`. As listas usam o mesmo componente `LineList`. |
| CA11, a seta › fica desabilitada no mês corrente | atendido | `disabled={offset === 0}` na seta ›. O teste "› fica desabilitada no mês corrente e habilitada em mês anterior" prova os dois estados. |
| CA11, API recusa mês futuro com erro | fora desta tarefa | Já provado nas tarefas 2 e 3. |
| Virada de ano | atendido | O teste "‹ ‹ pede os meses certos, atravessando a virada de ano" pede 2025-12 e 2025-11 a partir de 2026-01. `monthFormat.test.ts` cobre `shiftMonth('2026-01', -1)` e `shiftMonth('2025-12', 1)`. A conta é feita com inteiros, sem `Date`, então o fuso não interfere. |
| Voltar do convite para o mês corrente | atendido | Teste "gratuito: depois do convite, › volta a mostrar o mês corrente". |
| Resposta de um mês não aparece em outro | atendido | O estado guarda `key` por mês, e `loading` vale `true` quando a chave difere (`useSummary.ts`). |
| CA13, "Tentar de novo" | fora desta tarefa | É da tarefa 6. |

## Apontamentos
Nenhum.

Arquivos principais:
- `c:\Users\Usuário\pyla\apps\web\src\features\summary\pages\SummaryPage.tsx`
- `c:\Users\Usuário\pyla\apps\web\src\features\summary\pages\SummaryPage.test.tsx`
- `c:\Users\Usuário\pyla\apps\web\src\features\summary\api\useSummary.ts`
- `c:\Users\Usuário\pyla\apps\web\src\features\summary\monthFormat.ts`
