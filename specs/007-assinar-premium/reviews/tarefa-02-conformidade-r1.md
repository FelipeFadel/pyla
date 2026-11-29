# Parecer de Conformidade — Tarefa 2

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA2: pedido criado no banco em pendente (PENDING) | atendido | `subscriptions.service.ts:createOrder`; asserção de `status: 'PENDING'` em `subscription-orders-create.e2e-spec.ts` (teste "cria o pedido pendente...") |
| CA2: plano e preço do momento (copiados do plano, `priceCents`) | atendido | `subscriptions.service.ts` (`priceCents: plan.priceCents`); teste "mudar o preço do plano depois não altera o pedido" |
| CA2: prazo de 24h a partir da criação, com relógio fixo | atendido | `ORDER_TTL_MS` e `Clock` no service; o e2e fixa o relógio em 2026-03-10T12:00Z e espera `expiresAt` 2026-03-11T12:00:00.000Z |
| Plano inativo ou inexistente responde 404 | atendido | `findActivePlan` filtra `active: true`; dois testes de 404, e o de inativo confere que não há pedido gravado |
| Sem sessão responde 401 | atendido | `APP_GUARD` global (`JwtAuthGuard`) em `auth.module.ts:27`; teste "sem sessão: 401" |
| Pedido ligado ao usuário da sessão | atendido | o e2e confere `saved.userId` |
| Mostrar o formulário de cartão (parte de tela do CA2) | fora desta tarefa | front-end |
| RN17 (409/200 de pedido existente) e CA7/CA8 | fora desta tarefa | Tarefa 3 |
| Pagamento e gateway (CA3 a CA6, CA9 a CA11) | fora desta tarefa | Tarefas 4+ |

Testes: `npm test -w apps/api` deu 23 de 23 passando. `npm run lint -w apps/api` deu limpo. Não rodei o e2e, como você pediu. Pela leitura, as asserções são fortes: usam `toEqual` no corpo inteiro, conferem o estado no banco e usam relógio fixo. Não achei mock que teste o mock.

Os dois testes extras de 400 (planId ausente, campo extra) validam o DTO e não são escopo inflado relevante.

## Apontamentos
Nenhum.
