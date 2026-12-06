# Parecer de Conformidade — Tarefa 3

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA6: preço vazio, zero, negativo ou não numérico mostra a mensagem no campo ao sair dele, sem resultado | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/validation.ts:15-38`; `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/pages/CompareUnitCostPage.tsx:68-76`; teste "ao sair do campo %s com %s" em `CompareUnitCostPage.test.tsx` (partindo de um resultado visível, confere a descrição acessível, o estado inválido e a ausência de resultado) |
| CA6: tamanho vazio, zero, negativo ou não numérico, mesmo comportamento | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/validation.ts:41-51`; `CompareUnitCostPage.tsx:78-90`; mesmo teste parametrizado |
| CA6: a mensagem aparece quando o usuário sai do campo, não antes | atendido | `CompareUnitCostPage.tsx:22-24` e `44-46`; testes "não acusa erro antes de o usuário sair do campo" e "tira a mensagem quando o campo é corrigido" |
| CA7: na unidade "unidade", tamanho não inteiro é recusado com mensagem e não há resultado | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/validation.ts:52-54`; `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/unitCost.ts:24-29`; teste "recusa tamanho fracionado na unidade \"unidade\"" e "não calcula com contagem fracionada" |
| Limites máximos de preço e tamanho (não constam nos CAs; estão previstos nas decisões técnicas do `plan.md`: "os mesmos do registro de item") | previsto no plano, não conta como escopo inflado | `/home/felipe/topicos-especiais/pyla/apps/web/src/shared/limits/index.ts:2-3`, mesmos valores que saíram de `features/purchases/itemForm.ts` |
| Abandono no meio (nada é gravado) | atendido; o estado novo `leftFields` também fica só em memória | `CompareUnitCostPage.tsx:34` |
| CA5, CA8 a CA11 | fora desta tarefa | tarefas 4 a 6 |

Testes: `cd apps/web && npm test` passou, com 21 arquivos e 339 testes. Nenhum arquivo foi alterado.

## Apontamentos
