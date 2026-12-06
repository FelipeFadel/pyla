# Parecer de Conformidade — Tarefa 1

**Veredito:** APONTAMENTOS

## Critérios verificados
Caminhos relativos a `/home/felipe/topicos-especiais/pyla/apps/web/src/`.

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1: o link da página inicial leva a `/comparar`, com dois produtos em branco (nome opcional, preço, tamanho, unidade g/kg/mL/L/unidade), sem exigir compra ou produto registrado | atendido | `features/auth/pages/HomePage.tsx:42`; `app/routes.tsx:47-52`; `features/compare/pages/CompareUnitCostPage.tsx:16-76`; testes em `app/routes.test.tsx` (bloco `/comparar`) e `features/compare/pages/CompareUnitCostPage.test.tsx:20-32` |
| CA12: visitante sem sessão em `/comparar` é levado ao login | atendido | `app/routes.tsx:47` (filha de `RequireSession`); `app/routes.test.tsx`, "leva ao login quem não tem sessão" |
| CA13: ao sair ou recarregar e voltar, a tela está em branco | atendido (o teste simula sair e voltar remontando o componente) | `features/compare/pages/CompareUnitCostPage.tsx:18` (estado só em `useState`); `features/compare/pages/CompareUnitCostPage.test.tsx:34-51` |
| CA2 a CA11 | fora desta tarefa | tarefas 2 a 6 do plano |

Testes: `npm test` em `/home/felipe/topicos-especiais/pyla/apps/web` passou com 19 arquivos e 303 testes. Não encontrei comportamento além do pedido. O abandono descrito na spec (descartar sem aviso) está respeitado.

## Apontamentos
1. **Os valores de unidade no código divergem do glossário** — `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/pages/CompareUnitCostPage.tsx:4` (e `:10`, `:14`, `:67-71`)
   Critério violado: `docs/architecture.md` §5.1, "`unit` (KG/G/L/ML/UNIT)" e "**Dados e código em inglês, interface em português.**"
   Evidência: `const UNITS = ['g', 'kg', 'mL', 'L', 'unidade'] as const` usa o texto de tela como valor interno, inclusive `'unidade'`, em português. O padrão é `'g'`. O código já tem `type Unit = 'KG' | 'G' | 'L' | 'ML' | 'UNIT'` em `features/purchases/api/purchasesApi.ts:18`, com rótulos separados em `features/purchases/units.ts`. Os rótulos que a CA1 pede na tela (g, kg, mL, L, unidade) podem continuar como estão; a divergência é só nos valores. Ressalva: o glossário registra esses valores na linha de `PurchaseItem`, e o produto da comparação não é persistido. A tarefa 2 vai construir o cálculo sobre este tipo.
