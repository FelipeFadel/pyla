# Parecer de Conformidade — Tarefa 6

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA4: gateway recusa, então o pedido fica "recusado" | atendido | `subscriptions.repository.ts` `recordPayment`: se `status === 'rejected'`, faz `updateMany` de PENDING para REFUSED. A resposta devolve o status relido do banco. Isso fica em `subscriptions.service.ts:73-87`. |
| CA4: o usuário continua gratuito | atendido | O código não cria `Subscription` em nenhum caminho. O e2e afirma `subscription.count() === 0`. |
| CA4: o `Payment` fica gravado | atendido | `tx.payment.create` roda na mesma `$transaction`. O e2e confere `orderId`, `gatewayPaymentId`, `status`, `statusDetail` e `amountCents` 1990. |
| CA4: tentar de novo cria um pedido novo | atendido | O e2e faz um novo `POST /subscription-orders` e espera 201 com id diferente. Ele também confere que o pedido antigo segue REFUSED. |
| CA4: a tela informa a recusa e oferece tentar de novo | fora desta tarefa | A tarefa cobre só a API. A resposta traz `orderStatus: REFUSED` e `paymentStatus: rejected` para a tela usar. |
| CA5: aprovado ou em análise segue PENDING | atendido, sem regressão | `recordPayment` só muda o status quando o pagamento é `rejected`. Os testes da Tarefa 5 passam. |
| Guardas 409 (CA6 e CA10) e 502 (CA9) | fora desta tarefa | São das Tarefas 7 e 8. |

## Testes
- `npm test -w apps/api`: 8 arquivos e 37 testes passaram.
- `npm run lint -w apps/api`: sem erros.
- O e2e não foi rodado, conforme a instrução. Li o arquivo e ele prova CA4 de ponta a ponta:
  - ele cria o pedido pelo endpoint real;
  - mocka o gateway com `rejected`;
  - confere o 201 e o corpo exato `{orderId, orderStatus: 'REFUSED', paymentStatus: 'rejected'}`;
  - confere o pedido REFUSED no banco, o Payment gravado, nenhuma Subscription e o novo pedido com 201 e id diferente.
- A asserção não depende do mock, porque o `orderStatus` vem do banco.

## Apontamentos
Nenhum.

Observação sem bloqueio: `createPayment` foi renomeado para `recordPayment`. Não sobrou nenhuma referência ao nome antigo em `src/` nem em `test/`. A mudança no repository é a esperada pela arquitetura §2.1. Não vi escopo inflado.
