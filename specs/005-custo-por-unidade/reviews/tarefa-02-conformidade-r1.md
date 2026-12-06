# Parecer de Conformidade — Tarefa 2

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA2: açúcar de 1 kg por R$ 5,00 e de 500 g por R$ 3,00 mostra R$ 5,00/kg e R$ 6,00/kg, destaca o de 1 kg, sem botão | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/unitCost.ts:33`; `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/pages/CompareUnitCostPage.tsx:84`; teste de tela "mostra o custo por kg e destaca o mais barato, sem botão" em `CompareUnitCostPage.test.tsx` |
| CA3: produtos em mL e L mostram o custo de todos por litro | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/unitCost.ts:15`; teste "mostra o custo por litro quando há mL e L" |
| CA4: 12 e 10 ovos por R$ 12,00 mostram R$ 1,00 e R$ 1,20 por unidade, com a de 12 destacada | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/unitCost.ts:19`; teste "mostra o custo por unidade e destaca a cartela de 12" |
| CA5 a CA11 | fora desta tarefa | tarefas 3 a 6 |

Testes: `cd apps/web && npm test` passou, com 21 arquivos e 323 testes.

## Apontamentos
