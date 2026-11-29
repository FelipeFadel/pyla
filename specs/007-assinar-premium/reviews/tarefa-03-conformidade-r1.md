# Parecer de Conformidade — Tarefa 3

**Veredito:** APROVADO

Rodei `npm test -w apps/api` (6 arquivos, 25 testes passando) e `npm run lint -w apps/api` (sem erros). Não rodei o e2e, como pedido.

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA7: assinatura ativa ou cancelada com período em curso devolve 409 e não cria pedido | atendido | `subscriptions.repository.ts` (`isPremium` dentro da transação); `subscriptions.service.ts` (`ConflictException`); e2e: casos ACTIVE e CANCELED vigentes, ambos conferem `count() == 0` |
| CA7: a tela informa "assinatura já está ativa" | atendido na API | A mensagem é "Sua assinatura já está ativa." e o e2e confere o texto. A tela é de outra tarefa. |
| CA8: pendente dentro das 24h devolve o mesmo pedido (200), sem segundo pedido | atendido | `findFirst` com `status PENDING` e `expiresAt > now`; e2e confere 200, mesmo `id` e `count() == 1` |
| CA8: pendente vencido não bloqueia e gera pedido novo | atendido | e2e com relógio em +25h: 201, `id` diferente, 2 pedidos, antigo ainda `PENDING` (a expiração não é feita aqui, como a spec manda) |
| Assinatura com período vencido cria normalmente | atendido | e2e |
| Pedido `REFUSED`, `EXPIRED` ou `PAID` não bloqueia | atendido | e2e `it.each` |
| Abandono: dois cliques simultâneos | atendido | Transação `Serializable` com repetição em `P2034`. O e2e de concorrência exige 200 e 201, mesmo `id` e 1 pedido. |
| Controller devolve 201 ou 200 | atendido | `subscriptions.controller.ts`, documentado no Swagger |
| Índice `@@index([userId, status])` e migration | atendido | Decisão registrada na Tarefa 1; a migration só cria o índice. |

## Apontamentos
Nenhum.

Observação sem bloqueio: se a transação perder a corrida nas 3 tentativas, o `P2034` sobe como 500. Não há critério da spec que exija outro comportamento, e o teste simultâneo cobre o caso de dois cliques.
