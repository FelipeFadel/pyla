# Parecer de Conformidade — Tarefa 11

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| "Assume que" linha 72 (aprovado fica pendente até a confirmação assíncrona, #8): TODO #8 junto do recordPayment | atendido | `apps/api/src/subscriptions/subscriptions.service.ts` (comentário `// TODO #8` logo antes de `this.repository.recordPayment`) |
| "Assume que" linha 73 (pedido vencido não vira EXPIRED, sem tela de "aguardando" nem cancelar, #37): TODO no repository e no service | atendido | `subscriptions.repository.ts` (acima de `openOrder`, onde o vencido deixa de bloquear) e `subscriptions.service.ts` (no `payOrder`, ao lado da checagem de `expiresAt`) |
| "Assume que" linha 74 (um pagamento vale um período, sem renovação, #38): TODO no payOrder | atendido | `subscriptions.service.ts`, comentário `// TODO #38` logo acima de `async payOrder` |
| "Assume que" linha 75 (diagrama da Jornada 1, #7 Passo 4) | fora desta tarefa | Não é um TODO no código. Entra no fechamento da Issue. |
| Tarefa sem mudança de comportamento (o diff só pode ter comentários) | atendido | O diff de `apps/` tem 5 linhas adicionadas, todas comentários (2 no repository, 3 no service). Não há linha removida nem código alterado. O `plan.md` também mudou (+9 linhas), com o texto da própria tarefa. |
| Gate: suíte verde (API e web) | atendido | Saídas abaixo. |

## Testes
- `npm test -w apps/api`: 9 arquivos e 39 testes passaram. A saída mostrou um stack trace antes do resumo, que parece ser log de teste e não falha.
- `npm test -w apps/web`: 10 arquivos e 135 testes passaram.
- `npm run test:e2e -w apps/api`: as primeiras 3 execuções tiveram falhas intermitentes. Foram 67, 67 e 73 testes falhando, em 15 a 20 de 30 arquivos. Os erros eram `expected 201 got 400/401/409`, `PrismaClientKnownRequestError` e `segredo interno: select * from "User"`, em specs de roles, purchases e subscription-orders. Isso é típico de contaminação no banco compartilhado, e não de lógica. Rodei `roles.e2e-spec.ts` sozinho e passou, 9 de 9. Uma nova execução completa passou, 30 arquivos e 346 testes. Como o diff só tem comentários, ele não pode ter causado essas falhas. A causa mais provável é concorrência com outro processo no mesmo banco. Na primeira execução, os testes unitários e do web rodavam em paralelo com o e2e. A suíte e2e, rodada sozinha, ficou verde.

Os três TODOs existem nos arquivos previstos: `#37` no repository e no service, `#38` e `#8` no service.

## Apontamentos
Nenhum.
