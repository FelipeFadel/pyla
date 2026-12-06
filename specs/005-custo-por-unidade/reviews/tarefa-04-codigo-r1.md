# Parecer de Código — Tarefa 4

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum. O diff fica dentro de `features/compare/`: a conta continua no módulo puro `unitCost.ts`, a tela deriva o resultado dos campos sem guardá-lo, não há `fetch` e as classes usam apenas tokens.

## Sugestões (não bloqueiam)
- **A mensagem de incompatibilidade não tem região viva** (`apps/web/src/features/compare/pages/CompareUnitCostPage.tsx:122`). Ela surge enquanto o usuário digita, fica depois dos dois cards e não é anunciada por leitor de tela. As caixas `bg-perigo-fundo` que vi no resto do web têm `role="alert"` (ou são uma confirmação com tratamento próprio). Aqui `role="status"` provavelmente serve melhor e permitiria ao teste consultar por papel, como pede a §4 do `architecture.md`. A §4 não exige região viva, por isso não bloqueia. Na tarefa 2, a mesma sugestão para o resultado não foi aplicada.
- **Cor do texto diferente do padrão** (mesma caixa). Ela usa `text-texto`, enquanto as demais caixas de erro que vi usam `text-vermelho` pelo token `text-perigo`. Se a ideia não for tratar a mensagem como erro, pode ficar como está.
- **Retorno de três formas em `compareUnitCost`** (objeto, `'incompatible'` ou `undefined`). A tela precisa de `typeof comparison === 'object'` para separar os casos. Hoje é legível. Se as tarefas 5 e 6 acrescentarem estados, uma união com campo discriminante ficaria mais clara.

## Observações fora do escopo deste diff
- **Teste possivelmente instável.** Em `apps/web/src/features/subscription/pages/SubscriptionPage.test.tsx:63`, um teste falhou na suíte completa: o heading "Premium" foi procurado com a tela ainda em "Carregando…". O arquivo não está no diff e passou quando rodado isolado. É candidato a Issue de manutenção.

## Testes e lint
- `npm test`: 345 passaram e 1 falhou (o teste de assinatura acima), em 346.
- Nova rodada só com `SubscriptionPage.test.tsx` e `features/compare`: 51 de 51 passaram. A suíte completa não foi repetida.
- `npm run lint`: sem apontamentos.

Nenhum arquivo foi alterado. O parecer ainda precisa ser gravado pelo fluxo em `/home/felipe/topicos-especiais/pyla/specs/005-custo-por-unidade/reviews/tarefa-04-codigo-r1.md`.
