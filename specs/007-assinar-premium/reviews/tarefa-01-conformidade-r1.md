# Parecer de Conformidade — Tarefa 1

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec / plano) | Situação | Onde |
| --- | --- | --- |
| CA7 (base): o premium vale com status ativo ou cancelado e período ainda em curso. `isPremium` dá verdadeiro com `ACTIVE` + período futuro e com `CANCELED` + período futuro | atendido | `apps/api/src/subscriptions/premium.ts:12-21`; testes em `apps/api/src/subscriptions/premium.spec.ts:9-25` |
| Plano, Tarefa 1: falso com período vencido, com período nulo e com `EXPIRED` | atendido | `premium.spec.ts:27-34`, `:45-52`, `:54-61` |
| Arquitetura §5.1: `now < currentPeriodEnd`, comparação estrita | atendido | `premium.ts:20`; o teste do limite exato está em `premium.spec.ts:36-43` |
| CA2 (base): pedido com plano, preço do momento, status pendente e prazo de 24h | atendido (só o schema) | `apps/api/prisma/schema.prisma`, modelo `SubscriptionOrder` (`planId`, `priceCents`, `status @default(PENDING)`, `expiresAt`, `createdAt`) |
| CA3 (base): pagamento registrado e ligado ao pedido | atendido (só o schema) | `schema.prisma`, modelo `Payment` (`orderId` FK, `gatewayPaymentId @unique`, `status`, `statusDetail?`, `amountCents`) |
| `Subscription` ganha `status`/`currentPeriodEnd?`/`cancelAtPeriodEnd`, e o `// TODO #7` é removido | atendido | `schema.prisma`, modelo `Subscription`; migration `apps/api/prisma/migrations/20261129184936_add_subscription_order_and_payment/migration.sql:8-10` |
| A migration bate com o schema (enums, tabelas, índice único, FKs) | atendido | `migration.sql:1-48` |
| Fora de escopo respeitado: sem `WebhookEvent`, sem ativação, sem rotas | atendido | o diff toca só os 4 arquivos previstos |
| CA1, CA4, CA5, CA6, CA8 a CA11 | fora desta tarefa | Tarefas 2 a 10 |

Testes:
- Unitários (`npm test -w apps/api`): 5 arquivos, 23 testes, todos passaram.
- E2e (`npm run test:e2e -w apps/api`): 24 arquivos, 310 testes, todos passaram.

As duas primeiras rodadas de e2e falharam: 95 e cerca de 72 testes em 12 a 15 arquivos. Na hora havia outra execução do vitest e2e rodando ao mesmo tempo, num processo separado, contra o mesmo Postgres. Os erros combinam com isso: violação de FK no `user.deleteMany` e "No record was found for an update". Sem nenhum outro vitest rodando, a suíte passou inteira. Se o revisor de código também roda e2e em paralelo, vale serializar.

## Apontamentos

Nenhum apontamento bloqueante. Uma observação, sem bloqueio:

- O schema diverge do glossário `docs/architecture.md:302-303` e do ER `:390-405` em três pontos:
  - `Payment.amount` virou `amountCents`;
  - `Payment.paidAt` virou `createdAt`;
  - `SubscriptionOrder.gatewayReference` não existe.

  As três mudanças estão no `plan.md` aprovado, em Decisões técnicas, "Schema". O `amountCents` também segue a regra "dinheiro é centavo inteiro, campos `...Cents`" da própria §5.1. A correção da §5.1 e do ER fica para o fechamento (Passo 4), então não é falha desta tarefa. Precisa estar feita antes do PR.

Arquivos revisados:
- c:\Users\Usuário\pyla\apps\api\prisma\schema.prisma
- c:\Users\Usuário\pyla\apps\api\prisma\migrations\20261129184936_add_subscription_order_and_payment\migration.sql
- c:\Users\Usuário\pyla\apps\api\src\subscriptions\premium.ts
- c:\Users\Usuário\pyla\apps\api\src\subscriptions\premium.spec.ts
