# Parecer de Conformidade — Tarefa 1

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| Base de CA1: período de 1 mês de calendário (31/01 → 28/02) | atendido | `apps/api/src/subscriptions/period.ts:6-17`. Testes em `period.spec.ts`: 31/01→28/02, bissexto→29/02, 30/03→30/04, virada de ano, UTC, sem mutar a entrada. |
| Base de CA3 e CA6: pedido não regride, estados finais não voltam | atendido | `payment-state.ts:30-37` (`canTransitionOrder`). Testes de saída de PAID, REFUSED e EXPIRED, e PENDING→EXPIRED recusado, em `payment-state.spec.ts:50-66`. |
| Base de CA6: pagamento só avança de nível (`approved → in_process` recusado) | atendido | `payment-state.ts:7-25`. Testes em `payment-state.spec.ts:6-47`. |
| Base de CA7: `approved → refunded` e `charged_back` aceitos | atendido | `payment-state.spec.ts:14-17`. |
| Plano: `in_process → approved` aceito | atendido | `payment-state.spec.ts:6-8`. |
| Plano: tabela `WebhookEvent` com os campos previstos, sem relação e sem unicidade | atendido | `schema.prisma` (model `WebhookEvent`) e `migrations/20261129231604_add_webhook_event/migration.sql`. Os campos e a lista de outcomes batem com o plano. O SQL corresponde ao model. |

## Testes
- `npm test -w apps/api -- period payment-state`: 2 arquivos, 22 testes, todos passaram.
- `npm test -w apps/api`: 11 arquivos, 61 testes, todos passaram. A saída mostrou um stack trace do vitest antes do resumo. Não afetou o resultado e não vem dos arquivos desta tarefa.
- Não rodei `prisma validate` nem o build. O pedido era só testes unitários. A leitura do schema e do SQL não mostrou divergência entre os dois.

## Apontamentos
Nenhum.

Observação sem efeito no veredito: as funções puras não têm consumidor ainda. Isso é esperado, porque as Tarefas 4 a 7 as usam. Não há escopo além do plano: só os 6 arquivos previstos mudaram.
