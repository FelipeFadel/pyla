# Parecer de Conformidade — Tarefa 5

**Veredito:** APROVADO

Rodei `npm test -w apps/api`: 8 arquivos e 37 testes passaram. `npm run lint -w apps/api` terminou sem avisos. Não rodei o e2e, como você pediu. Li o e2e novo e a implementação, mas não vi o e2e passar.

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA3: o servidor cria o pagamento com o valor do pedido, nunca um valor do cliente | atendido | `subscriptions.service.ts` (payOrder): `amountCents: order.priceCents`. `pay-order.dto.ts` não tem campo de valor. A validação global usa `forbidNonWhitelisted` (`validation.pipe.ts:21`). |
| CA3: o pagamento fica registrado e ligado ao pedido | atendido | `repository.createPayment` grava `orderId`, `gatewayPaymentId`, `status`, `statusDetail` e `amountCents` do pedido. O e2e confere todos esses campos (`subscription-orders-pay.e2e-spec.ts`). |
| CA5: com `approved` ou `in_process` o pedido continua PENDING e não vira premium | atendido | O service devolve `order.status` (lido antes do pagamento) e não atualiza o pedido. O e2e roda as duas respostas com `it.each` e confere `orderStatus: 'PENDING'`, o status PENDING no banco e `subscription.count() === 0`. |
| CA3: um corpo com `amount` é recusado com 400 | atendido | O e2e envia `{...corpo, amount: 1}`, espera 400 e confere que o gateway não foi chamado e que não há `Payment`. |
| CA3: o gateway recebeu o valor do pedido | atendido | O e2e confere `toHaveBeenCalledWith({ amountCents: 1990, ... })` com o `priceCents` do plano. |
| CA10, parte do 404 (RN21) | atendido, adiantado como você previu | `findOrderByIdAndUser` filtra por `userId`. O e2e cobre pedido de outro usuário e pedido inexistente: 404, sem chamada ao gateway e sem `Payment`. |
| Idempotência (seção "Abandono no meio") | atendido | A chave é `${orderId}:${attempt}`, e o e2e confere `${orderId}:1`. |
| CA4 (`rejected`), CA6/CA10 (409) e CA9 (502) | fora desta tarefa | Tarefas 6, 7 e 8. |

## Apontamentos
Nenhum.
