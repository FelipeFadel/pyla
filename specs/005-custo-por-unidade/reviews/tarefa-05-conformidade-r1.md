# Parecer de Conformidade — Tarefa 5

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA9: mesmo menor custo exato: a tela indica empate e destaca todos os empatados | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/unitCost.ts:54,70`; `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/pages/CompareUnitCostPage.tsx:111,122`; testes em `CompareUnitCostPage.test.tsx` ("indica empate e destaca todos os empatados") e `unitCost.test.ts` (vários empatados; igualdade entre os mais caros não é empate) |
| CA10: custos diferentes que pareceriam iguais com 2 casas aparecem com 4, e a comparação usa o valor exato | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/unitCost.ts:36-41,58-64`; `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/formatCost.ts`; testes em `CompareUnitCostPage.test.tsx` ("mostra 4 casas quando os custos se confundem com 2") e `unitCost.test.ts` (comparação exata; 4 casas mesmo fora do menor) |
| CA11: adicionar e remover produtos | fora desta tarefa | tarefa 6 |

## Apontamentos

Nenhum.

---

Testes: `cd apps/web && npm test` passou, com 22 arquivos e 351 testes.

Não encontrei comportamento além do que a spec pede, e o diff não introduz termo de domínio novo. O tratamento de abandono (CA13) não muda, porque o resultado continua derivado do estado em memória.

Não alterei nenhum arquivo. O parecer não foi gravado em `specs/005-custo-por-unidade/reviews/`; a gravação fica com o fluxo.
