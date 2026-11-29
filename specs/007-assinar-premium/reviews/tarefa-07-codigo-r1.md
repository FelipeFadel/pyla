# Parecer de Código — Tarefa 7

**Veredito:** APONTAMENTOS

`npm test -w apps/api` passou (37 testes). `npm run lint -w apps/api` rodou sem saída de erro. Não rodei o e2e, como pedido.

## Apontamentos (bloqueiam)
1. **Corrida entre a checagem de pagamento existente e a trava deixa cobrar duas vezes** — `apps/api/src/subscriptions/subscriptions.service.ts`, trecho `hasBlockingPayment` seguido de `acquirePayLock` (diff, linhas ~74–85).
   Regra violada: CA6 (não cobrar duas vezes). A §2.1 pede que a regra de negócio fique no service e seja coerente. A trava só serializa quem chega junto, e não protege quem checou antes.
   Prejuízo concreto: o pedido com pagamento `approved` ou `in_process` segue `PENDING`, então `acquirePayLock` (que só exige `PENDING` e `payingSince` nulo) não o barra. Sequência possível:
   - B lê `hasBlockingPayment = false`.
   - A grava o pagamento e libera a trava no `recordPayment`.
   - B adquire a trava e chama o gateway de novo.
   - O cartão é cobrado duas vezes, com chave de idempotência nova (`:2`).
   A janela é pequena, mas o teste de concorrência não a exerce, porque as duas requisições disputam a trava durante os 150 ms do gateway.
   Correção sugerida: repetir `hasBlockingPayment` depois de adquirir a trava. Se der positivo, liberar a trava e responder 409.

2. **`finally` pode mascarar o erro original** — `subscriptions.service.ts`, bloco `finally` (`if (!recorded) await this.repository.releasePayLock(order.id)`).
   Regra violada: o ponto de atenção da tarefa pede "sem mascarar o erro original". É o padrão de tratamento de erro que esconde a falha.
   Prejuízo concreto: se o banco estiver indisponível, a mesma queda que fez o `recordPayment` falhar fará o `releasePayLock` lançar. A exceção do `finally` substitui a original (falha do gateway ou da gravação) e a causa some do log. Há também um caso pior: o cartão foi cobrado, o `recordPayment` falhou, e o erro que sobe é só o da liberação. Falta um `try/catch` em volta da liberação, que registre o erro e não o propague.

## Sugestões (não bloqueiam)
- `releasePayLock` e a liberação dentro do `recordPayment` limpam por `orderId`, sem comparar o valor de `payingSince`. Se a requisição A passar de 30 s, B tomar a trava e A terminar, A apaga a trava de B. Com o timeout do gateway em 10 s é improvável, mas liberar com `where: { id, payingSince: <valor adquirido> }` fecharia o caso.
- `hasBlockingPayment`, `acquirePayLock` e `releasePayLock` recebem só `orderId`, sem `userId` (RN21). A posse já foi verificada por `findOrderByIdAndUser` antes, e `countPaymentsByOrder` segue o mesmo padrão. Vale um comentário dizendo que o chamador valida a posse.
- O teste de concorrência é determinístico no resultado ([201, 409]), mas não distingue 409 pela trava de 409 por pagamento já gravado. Vale um comentário ou uma asserção que deixe claro qual caminho foi exercido.
- A migration e o schema estão corretos. O único conteúdo novo é `payingSince DateTime?` (`TIMESTAMP(3)` nulo). O resto do diff do schema é só realinhamento do `prisma format`.
- O uso do `Clock` está correto: há um único `this.clock.now()`, sem `new Date()` solto no service. O `new Date(now.getTime() - ...)` do repository deriva do `now` recebido.
- A ordem das verificações bate com o plano: 404, 409 de status, 409 de vencido, 409 de pagamento existente, trava, gateway. As mensagens estão em português, e o service não importa Prisma (só o enum gerado, aceitável). A contagem de tentativas fica depois da trava. A trava é liberada na mesma transação do `recordPayment`.

## Observações fora do escopo deste diff
- Pedido `PENDING` com pagamento `rejected` não passa a `REFUSED` se a gravação do pedido falhar. Isso vem da Tarefa 6 e já está coberto pelo plano da #8.
- O `release` do `finally` não cobre queda do processo entre o gateway e o `recordPayment`. Só a janela de 30 s resolve, e o pagamento sem registro é recuperado pela #8, como já decidido na Tarefa 5.

Arquivos revisados:
- `c:\Users\Usuário\pyla\apps\api\src\subscriptions\subscriptions.service.ts`
- `c:\Users\Usuário\pyla\apps\api\src\subscriptions\subscriptions.repository.ts`
- `c:\Users\Usuário\pyla\apps\api\prisma\schema.prisma`
- `c:\Users\Usuário\pyla\apps\api\prisma\migrations\20261129195959_add_subscription_order_paying_since\migration.sql`
- `c:\Users\Usuário\pyla\apps\api\test\subscription-orders-pay-guards.e2e-spec.ts`
