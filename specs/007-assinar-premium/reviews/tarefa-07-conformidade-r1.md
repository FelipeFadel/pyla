# Parecer de Conformidade — Tarefa 7

**Veredito:** APONTAMENTOS

Rodei `npm test -w apps/api`: 37 testes passaram. `npm run lint -w apps/api` não reportou nada. Não rodei o e2e, como você pediu. Li o e2e novo (`apps/api/test/subscription-orders-pay-guards.e2e-spec.ts`) e avaliei se ele prova os critérios.

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA6: pagamento `approved` ou `in_process` existente, pagar de novo dá 409 sem chamar o gateway | atendido no caso sequencial. Há uma janela de corrida, ver apontamento 1. | `subscriptions.service.ts` (`hasBlockingPayment`, antes do gateway); e2e `it.each(['approved','in_process'])` com `createCardPayment` não chamado |
| CA10: pedido de outro usuário dá 404 | atendido | `findOrderByIdAndUser` devolve nulo e vira `NotFoundException`; e2e "outro usuário" |
| CA10: pedido fora de PENDING dá 409 sem chamar o gateway | atendido | guarda `order.status !== PENDING`; e2e REFUSED, PAID e EXPIRED |
| Pedido pendente vencido dá 409 sem chamar o gateway (plano, Tarefa 7) | atendido | `expiresAt <= now` no service; e2e confirma que o pedido segue PENDING |
| Dois pagamentos simultâneos (decisões r1 da Tarefa 5, item 1, e da Tarefa 6, item 2) | atendido para pagamentos simultâneos de verdade, com a ressalva do apontamento 1 | `acquirePayLock`, `releasePayLock`, `recordPayment` libera a trava; e2e "dois pagamentos simultâneos" (201 e 409, gateway chamado 1 vez, 1 pagamento) |
| Escopo extra (`payingSince`, migration, trava) | conforme o autorizado | `schema.prisma` e a migration só adicionam a coluna anulável |

## Apontamentos
1. **A ordem das guardas deixa uma janela de cobrança dupla (CA6).** — `apps/api/src/subscriptions/subscriptions.service.ts`, trecho `hasBlockingPayment` seguido de `acquirePayLock`
   Critério violado: CA6, "recusa (409) sem chamar o gateway, para não cobrar duas vezes".
   Evidência:
   - O service chama `hasBlockingPayment` e só depois `acquirePayLock`.
   - A requisição B pode ver "sem pagamento bloqueante" e ser suspensa. Enquanto isso, A grava o pagamento `approved` e libera a trava na mesma transação em `recordPayment`.
   - B então adquire a trava, porque `payingSince` voltou a nulo e o pedido continua PENDING. B chama o gateway e cobra pela segunda vez.
   - O e2e simultâneo não cobre isso. Os dois pedidos disputam a trava ao mesmo tempo, então um deles falha em `acquirePayLock`.
   - A correção é verificar `hasBlockingPayment` de novo depois de adquirir a trava, ou antes de chamar o gateway. Ela vale também para o status do pedido. Esse caso já está coberto, porque `acquirePayLock` filtra por PENDING.
   - Se você preferir tratar o risco como aceito, a decisão fica registrada no arquivo de decisões.

Não há outros desvios. Não apontei a falta do 502, que é da Tarefa 8, nem o escopo extra da trava.
