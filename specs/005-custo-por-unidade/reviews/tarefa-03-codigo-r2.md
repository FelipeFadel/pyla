# Parecer de Código — Tarefa 3

**Veredito:** APROVADO

Rodada 2. `npm test` passou, com 22 arquivos e 341 testes. `npm run lint` (`oxlint`) saiu sem apontamentos, e `npx tsc -b --noEmit` não acusou erro. Não alterei nenhum arquivo.

Caminhos relativos a `/home/felipe/topicos-especiais/pyla/apps/web/src/`.

## Apontamentos (bloqueiam)

Nenhum.

O apontamento 1 da rodada 1 (regra de preço e tamanho copiada) está resolvido:

- `NumberRule`, `readNumber`, `readRequired`, `readPrice` e `readPackageSize` existem só em `shared/validation/index.ts`.
- `features/purchases/itemForm.ts` e a comparação usam esse mesmo código.
- Em `features/compare/validation.ts` ficou apenas a regra do inteiro na unidade "unidade".
- A mensagem do máximo de tamanho agora deriva de `PACKAGE_SIZE_MAX_MILLIS`.
- Comparei com a versão de `itemForm.ts` no commit `a786e14`: as mensagens, os limites e o tratamento do sinal negativo são os mesmos.

## Sugestões (não bloqueiam)

- `shared/limits/index.ts` tem duas constantes e um único consumidor, `shared/validation`. Elas poderiam morar nele. O comentário em `features/compare/unitCost.ts` que cita `shared/limits` mudaria junto.
- `features/purchases/itemForm.ts` importa `millisToText` por meio do reexport em `./itemValues`, mas `readPrice` e `formatMoney` vêm direto de `shared/`. Importar `millisToText` direto de `shared/format` evitaria o repasse.
- Continuam valendo as sugestões da rodada 1 que não foram aplicadas, conforme `tarefa-03-decisoes-r1.md`: o `onBlur` no `div` que envolve o campo e os ids repetidos em `features/compare/pages/CompareUnitCostPage.tsx`.

## Observações fora do escopo deste diff

- `docs/architecture.md` se contradiz sobre a hospedagem do web: o §5.3 diz Static Site no Render, e o §7 diz Vercel, com duas origens. É candidata a Issue de manutenção (já registrada na rodada 1).

## Nota para o fluxo

- `/home/felipe/topicos-especiais/pyla/specs/005-custo-por-unidade/reviews/tarefa-03-decisoes-r1.md` registra que a triagem foi delegada ao agente orquestrador e que as decisões são do agente. A constituição (§7 de `.agents/rules/utf-rules.md`) diz que nenhum agente aceita apontamento em nome do usuário. Não é defeito de código e não muda o veredito, mas vale o usuário confirmar a decisão antes do PR.
- Este parecer precisa ser gravado por quem conduz o fluxo em `/home/felipe/topicos-especiais/pyla/specs/005-custo-por-unidade/reviews/tarefa-03-codigo-r2.md`.
