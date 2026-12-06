# Parecer de Conformidade — Tarefa 4

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA5: alterar preço, tamanho ou unidade atualiza o resultado enquanto digita | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/pages/CompareUnitCostPage.tsx:37-38`; teste em `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/pages/CompareUnitCostPage.test.tsx:129-151` |
| CA5: campo vazio ou inválido faz o resultado sumir | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/unitCost.ts:36-37`; teste em `CompareUnitCostPage.test.tsx:153-171` (preço e tamanho, vazio e não numérico) |
| CA8: famílias diferentes, com todos preenchidos, mostram mensagem clara de que não são comparáveis | atendido | `unitCost.ts:39-42`, `CompareUnitCostPage.tsx:122-127`; testes em `CompareUnitCostPage.test.tsx:173-203` |
| CA8: nenhum custo é mostrado | atendido | `CompareUnitCostPage.tsx:38,106`; `expectNoResult()` em `CompareUnitCostPage.test.tsx:181`; `unitCost.test.ts:50-59` |
| CA9, CA10, CA11 | fora desta tarefa | tarefas 5 e 6 |

## Apontamentos

Nenhum.

Testes: `cd apps/web && npm test` terminou com 22 arquivos e 346 testes passando. Não encontrei no diff comportamento fora do que a spec pede, e não alterei nenhum arquivo.

O parecer não foi gravado em `specs/005-custo-por-unidade/reviews/`, porque sou somente leitura. O arquivo previsto é `/home/felipe/topicos-especiais/pyla/specs/005-custo-por-unidade/reviews/tarefa-04-conformidade-r1.md`.
