# Parecer de Conformidade — Tarefa 2 (rodada 2)

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA2 (API): cria pedido PENDING no banco, com o plano, o preço do momento e prazo de criação + 24h | atendido | `subscriptions.service.ts` (`createOrder`, `ORDER_TTL_MS`); e2e `subscription-orders-create.e2e-spec.ts`: o teste de 201 confere `priceCents` 1990, `status` PENDING e `expiresAt` 2026-03-11T12:00Z, com `Clock` fixo |
| O preço do pedido não muda quando o plano muda | atendido | e2e "mudar o preço do plano depois não altera o pedido": o plano passa a 5000 e o pedido continua em 1990 |
| Plano inativo ou inexistente responde 404 | atendido | `PlansService.findActiveById` lança `NotFoundException`; dois e2e e o unit `plans.service.spec.ts` |
| Sem sessão responde 401 | atendido | e2e "sem sessão: 401". O controller não tem guard próprio, então o guard global cobre a rota. O e2e prova isso, mas eu não o rodei. |
| Valor vindo do cliente não é aceito | atendido | e2e "campo extra: 400" (`priceCents` no corpo é rejeitado) |
| Mudança em `plans` (`findActiveById`, export) | esperado, dentro do escopo | `plans.service.ts`, `plans.repository.ts`, `plans.module.ts`; sem comportamento novo exposto |

## Verificação executada
- `npm test -w apps/api`: 6 arquivos e 25 testes passaram.
- `npm run lint -w apps/api`: sem erros.
- O e2e não foi rodado, como o orquestrador pediu.

## Apontamentos
Nenhum. Não há escopo inflado. RN17/409, CA8, pagamento e gateway são das Tarefas 3+, e a falta deles nesta tarefa não foi apontada.
