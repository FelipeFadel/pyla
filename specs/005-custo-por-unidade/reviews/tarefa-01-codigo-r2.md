# Parecer de Código — Tarefa 1

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

O que foi conferido no diff contra `docs/architecture.md`:
- A rota `/comparar` é carregada sob demanda e fica dentro de `RequireSession` (§2, padrão 3).
- A página está em `features/compare/pages/`, não chama `fetch`, não importa de outra feature e usa os campos de `shared/form` (§4).
- O estado de UI fica em `useState` (§4).
- Não há cor nem espaçamento literal no JSX, e os tokens usados existem no `index.css`.
- Os campos têm rótulo, cada produto é um `fieldset` com `legend`, e os testes consultam por papel e rótulo (§4, Acessibilidade).
- O apontamento aceito na rodada 1 está corrigido: os valores internos agora são `KG/G/ML/L/UNIT`, como no glossário (§5.1), e o texto de tela fica só no rótulo.

Verificações rodadas em `/home/felipe/topicos-especiais/pyla/apps/web`:
- `npm test`: 19 arquivos e 303 testes passaram.
- `npm run lint` (oxlint): sem apontamentos.
- `npx tsc -p tsconfig.app.json --noEmit`: sem erros (verificação extra).

## Sugestões (não bloqueiam)
- `apps/web/src/features/compare/pages/CompareUnitCostPage.tsx:4`: `type Unit` agora é idêntico ao de `features/purchases/api/purchasesApi.ts:18`. Importá-lo dali violaria a §4. A Tarefa 2 já vai mover `parseCents` e `parseMillis` para `shared/`, e é um bom momento para levar `Unit` junto. Não bloqueia porque é só um tipo, sem regra de cálculo, e a comparação não envia nada à API.
- `CompareUnitCostPage.tsx:41` (com o `clear-both` na linha 44): o par `float-left w-full` na `legend` é um contorno de layout que não se explica sozinho. Um comentário de uma linha evitaria que alguém o removesse como classe sobrando.
- `CompareUnitCostPage.tsx:38-40`: a chave e os ids derivam da posição na lista. Hoje não há prejuízo, porque a lista é fixa e os campos são controlados. Na Tarefa 6 (remover produtos), convém um id estável por produto, sobretudo se a Tarefa 3 guardar estado local por campo, que passaria para o produto vizinho.
- `apps/web/src/features/compare/pages/CompareUnitCostPage.test.tsx:31-37`: a asserção sobre os atributos `value` das opções verifica um detalhe interno que o usuário não vê. Quando os testes de cálculo da Tarefa 2 cobrirem as unidades pelo resultado na tela, ela pode sair.

## Observações fora do escopo deste diff
- `docs/architecture.md` se contradiz sobre a hospedagem do web: a §5.3 diz Static Site no Render, com rewrite `/api/*`, e a §7 (ID19 e "Duas origens") diz Vercel. É candidata a Issue de manutenção.
