# Parecer de Conformidade — Tarefa 3

**Veredito:** APROVADO

## Critérios verificados
Caminhos relativos a `/home/felipe/topicos-especiais/pyla/apps/web/src/`.

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA6: preço vazio, zero, negativo ou não numérico mostra a mensagem no campo ao sair dele, sem resultado | atendido | `shared/validation/index.ts:34-43`; `features/compare/pages/CompareUnitCostPage.tsx:69-78`; teste "ao sair do campo %s com %s" em `CompareUnitCostPage.test.tsx` |
| CA6: tamanho vazio, zero, negativo ou não numérico, mesmo comportamento | atendido | `shared/validation/index.ts:46-55`; `CompareUnitCostPage.tsx:79-91`; mesmo teste parametrizado |
| CA6: a mensagem aparece ao sair do campo, não antes | atendido | `CompareUnitCostPage.tsx` (`errorsOf`, `leave`); testes "não acusa erro antes de o usuário sair do campo" e "tira a mensagem quando o campo é corrigido" |
| CA7: na unidade "unidade", tamanho não inteiro é recusado com mensagem e não há resultado | atendido | `features/compare/validation.ts:5-11`; `features/compare/unitCost.ts` (`readPackage`); testes "recusa tamanho fracionado na unidade \"unidade\"" e "não calcula com contagem fracionada" |
| Limites máximos de preço e tamanho (não estão nos CAs; o `plan.md` manda usar os mesmos do registro de item) | previsto no plano, não é escopo inflado | `shared/limits/index.ts`; testes em `unitCost.test.ts` e na tela |
| Abandono no meio (nada é gravado) | atendido; `leftFields` fica só em memória | `CompareUnitCostPage.tsx` |
| CA5, CA8 a CA11 | fora desta tarefa | tarefas 4 a 6 |

A correção aceita na rodada 1 move a regra de preço e tamanho para `shared/validation`, usada pelo registro de item e pela comparação. Pelo diff, as mensagens, os mínimos e os máximos do registro de item continuam os mesmos. A mensagem de máximo do tamanho agora vem da constante e continua resultando em "99999,999".

Testes: `cd apps/web && npm test` passou, com 22 arquivos e 341 testes. Nenhum arquivo foi alterado por mim.

## Apontamentos

---

Observação de processo, fora do veredito: `/home/felipe/topicos-especiais/pyla/specs/005-custo-por-unidade/reviews/tarefa-03-decisoes-r1.md` registra que a triagem foi delegada pelo usuário ao agente orquestrador e que "as decisões abaixo são do agente". O §7 de `.agents/rules/utf-rules.md` diz que "Nenhum agente aceita apontamento em nome dele". Vale o usuário confirmar a triagem antes do PR. Não verifiquei se houve essa delegação.

Este parecer ainda precisa ser gravado, sem edição, em `/home/felipe/topicos-especiais/pyla/specs/005-custo-por-unidade/reviews/tarefa-03-conformidade-r2.md`. Eu não o gravei, pois sou somente leitura.
