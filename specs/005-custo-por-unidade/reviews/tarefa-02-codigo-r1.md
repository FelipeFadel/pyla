# Parecer de Código — Tarefa 2

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- **Teste que vai quebrar na tarefa 6** (`apps/web/src/features/compare/pages/CompareUnitCostPage.test.tsx`, teste "mostra o custo por kg..."): `expect(screen.queryByRole('button')).not.toBeInTheDocument()` proíbe qualquer botão na tela. O CA11 vai adicionar os de adicionar e remover, e o teste falhará sem o CA2 ter regredido. O resultado aparecer sem nenhum clique já prova o "sem clicar em botão".
- **Reexport em `apps/web/src/features/purchases/itemValues.ts:4`**: `parseCents` e `parseMillis` ficam com dois caminhos de import. O plano diz que as funções "saem" para `shared/`. Apontar `itemForm.ts`, `NewPurchasePage.tsx` e `itemValues.test.ts` direto para `shared/format` elimina a indireção.
- **Testes dos parsers divididos**: a cobertura completa continua em `features/purchases/itemValues.test.ts`, via reexport. O novo `shared/format/parseNumber.test.ts` repete só parte dela. Mover os `describe` de `parseCents` e `parseMillis` para junto do código segue a regra "testes ficam ao lado do arquivo testado" (architecture §3).
- **`costsCents` é fracionário** (`apps/web/src/features/compare/unitCost.ts:54`, por exemplo 333,33...). O §5.1 reserva o sufixo `...Cents` para centavo inteiro. Não bloqueia porque o valor não é persistido nem usado na comparação, e o plano prevê arredondamento só na exibição. Um nome ou comentário que deixe claro que não é inteiro evita que alguém o some ou compare depois.
- **Tipo `Unit` repetido**: `unitCost.ts:3` é idêntico a `features/purchases/api/purchasesApi.ts:18`. A feature `compare` não pode importar o `api/` de outra (§4), então o lugar comum seria `shared/`. A repetição já existia na tela desde a tarefa 1; o diff apenas a moveu.
- **Anúncio do resultado** (`CompareUnitCostPage.tsx:84`): o custo aparece sem clique e sem região viva, então um leitor de tela não é avisado. O §4 não exige isso.

## Para as próximas tarefas (não são defeitos deste diff)
- A recusa de famílias diferentes (parte do CA8) já está implementada e testada em `unitCost.ts:36-37`, embora seja da tarefa 4. O "teste primeiro" do plano para a tarefa 4 ("falha porque famílias diferentes ainda não são recusadas") não vai mais falhar por esse motivo, só pela falta da mensagem.
- `compareUnitCost` devolve `undefined` tanto para campo incompleto quanto para família diferente. A tarefa 4 vai precisar distinguir os dois casos.
- O plano manda usar os mesmos limites de preço e tamanho do registro de item. Eles estão em `features/purchases/itemForm.ts` (`PRICE_MAX_CENTS`, `PACKAGE_SIZE_MAX_MILLIS`). Na tarefa 3, convém levá-los para `shared/` em vez de copiar. Com os limites aplicados, a guarda `Number.isSafeInteger` (`unitCost.ts:29`) provavelmente fica redundante.

## Observações fora do escopo deste diff
- `features/plans/components/PlanList.tsx` e `features/subscription/components/PlanCard.tsx` criam cada um o seu `Intl.NumberFormat` de BRL, em vez de usar `formatMoney` de `shared/format`. É candidata a Issue de manutenção.

## Verificação executada (em /home/felipe/topicos-especiais/pyla/apps/web)
- `npm test`: 21 arquivos e 323 testes passaram.
- `npm run lint`: sem apontamentos.
- `npx tsc -p tsconfig.app.json --noEmit` (extra, além do pedido): sem erros.

Nenhum arquivo foi alterado.
