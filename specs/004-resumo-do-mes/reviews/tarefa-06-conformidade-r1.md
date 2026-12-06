# Parecer de Conformidade — Tarefa 6

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA13: rede caída mostra mensagem clara com "Tentar de novo", sem total nem listas | atendido | `apps/web/src/features/summary/pages/SummaryPage.tsx:117-126`; teste "rede caída" em `SummaryPage.test.tsx` (bloco `falha de carregamento`) |
| CA13: erro 500 do servidor mostra mensagem clara com "Tentar de novo", sem total nem listas | atendido | `SummaryPage.tsx:117-126`; teste "erro 500". Ele também confere que o texto cru do servidor "Erro interno." não aparece. |
| CA13: nenhum total ou lista parcial na falha | atendido | `useSummary.ts:43-44` e `SummaryPage.tsx:134`. `expectNothingShown` confere `summary-total`, `list` e `region`. |
| CA13: tentar de novo com sucesso mostra o resumo | atendido | `useSummary.ts:36-39` (`refetch`) e `SummaryPage.tsx:122`; teste "tentar de novo com sucesso" |
| O refetch repete o mês exibido | atendido | O teste "repete a busca do mês exibido" confere que as chamadas 2 e 3 do fetch pedem `?month=2026-11`. O `useEffect` do hook depende de `month`. |
| 403 segue como convite ao premium, sem "Tentar de novo" (escopo da tarefa 5 preservado) | atendido | `SummaryPage.tsx:72` (`isInvite`), `:108-115` e `:117` (`!isInvite`); teste "o convite ao premium (403)..." |

Resultado dos comandos, rodados pelo PowerShell em `apps/web`:
- Linha de resumo do `npm test`: `Test Files  24 passed (24)` e `Tests  384 passed (384)`.
- `npm run lint` (oxlint): sem achados.
- `npx tsc -b`: saiu com código 0, sem erros.

## Apontamentos
Nenhum bloqueante.

Observação fora do critério, para o revisor de código e sem peso aqui: `SummaryPage.tsx:67` tem `} =useSummary(` sem espaço depois do `=`. É estilo, não conformidade.
