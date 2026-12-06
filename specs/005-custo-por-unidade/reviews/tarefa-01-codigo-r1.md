# Parecer de Código — Tarefa 1

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

O que foi conferido no diff contra `docs/architecture.md`:
- Rota `/comparar` com lazy loading e dentro de `RequireSession` (§2, padrão 3).
- A página fica em `features/compare/pages/`, não chama `fetch` nem importa de outra feature, e usa os campos de `shared/form` (§4).
- O estado de UI fica em `useState` (§4).
- Não há cor nem espaçamento literal no JSX.
- Os campos têm rótulo e os produtos são agrupados por `fieldset`/`legend`. Os testes consultam por papel e rótulo (§4, Acessibilidade).

Verificações rodadas em `/home/felipe/topicos-especiais/pyla/apps/web`:
- `npm test`: 19 arquivos e 303 testes passaram.
- `npm run lint` (oxlint): sem apontamentos.
- `tsc -p tsconfig.app.json --noEmit`: sem erros (verificação extra).

## Sugestões (não bloqueiam)
- `apps/web/src/features/compare/pages/CompareUnitCostPage.tsx:33-37`: o par `float-left w-full` na `legend` com `clear-both` no `div` é um contorno de layout que não se explica sozinho. Um comentário de uma linha evitaria que alguém o removesse como classe sobrando.
- `CompareUnitCostPage.tsx:28-30`: a chave e os ids derivam da posição na lista. Hoje não há prejuízo, porque os campos são controlados e a lista é fixa. Na Tarefa 6 (remover produtos), convém um id estável por produto, sobretudo se houver estado local por campo, como o "já saiu do campo" da Tarefa 3, que passaria para o produto vizinho.
- `CompareUnitCostPage.tsx:4`: `UNITS` repete o conjunto de unidades de `features/purchases/units.ts` (`UNIT_LABELS`). Não tratei como duplicação de regra: os códigos e o rótulo de contagem diferem (`un` lá, `unidade` pelo CA1), e importar de outra feature não seria o caminho. Se a Tarefa 2 precisar de fatores ou famílias de unidade que `purchases` já defina, o lugar comum é `shared/`.

## Observações fora do escopo deste diff
- `docs/architecture.md` se contradiz sobre a hospedagem do web: a §5.3 diz Static Site no Render, com rewrite `/api/*`; a §7 (ID19 e "Duas origens") diz Vercel. É candidata a Issue de manutenção.
