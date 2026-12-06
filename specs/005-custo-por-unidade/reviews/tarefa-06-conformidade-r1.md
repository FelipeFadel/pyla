# Parecer de Conformidade — Tarefa 6

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA11 — adicionar e remover produtos, de 2 a 10 | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/pages/CompareUnitCostPage.tsx:28-29, 54-61, 135-159`; teste em `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/pages/CompareUnitCostPage.test.tsx:335` |
| CA11 — o resultado só aparece com todos os da lista preenchidos e válidos | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/unitCost.ts:47`; teste em `CompareUnitCostPage.test.tsx:362` |

## Apontamentos

## Observações sobre o método

- Testes: `cd apps/web && npm test` passou, com 22 arquivos e 356 testes.
- O diff não traz comportamento que a spec não pediu. O teste de empate parcial (`CompareUnitCostPage.test.tsx:383`) vem da triagem da tarefa 5, que mandou levá-lo à tarefa 6.
- A asserção antiga "nenhum botão" (CA2, "sem clicar em botão nenhum") passou a exigir que o único botão seja "Adicionar produto". Continua provando que não há botão de calcular.
- Nenhum arquivo foi alterado.

## Fora do veredito (não bloqueante, para a triagem ou o revisor de código)

- O botão "Remover" (`CompareUnitCostPage.tsx:135-144`) usa `bg-perigo-fundo text-perigo`. Em `/home/felipe/topicos-especiais/pyla/docs/design-tokens.md`, a variante destrutiva é fundo `perigo` com texto branco, e `perigo-fundo` é o fundo de hover da ação destrutiva. A spec diz que "a tela segue `docs/design-tokens.md`", mas numa linha de "Fora de escopo", não num critério de aceite. Por isso não reprovei.
