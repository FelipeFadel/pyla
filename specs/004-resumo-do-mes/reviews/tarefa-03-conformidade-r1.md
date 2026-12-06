# Parecer de Conformidade — Tarefa 3

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA5: gratuito pedindo mês anterior recebe 403 com convite ao premium, e nenhum dado é lido nem devolvido | atendido | `summary.service.ts` (bloco novo logo após a validação de mês futuro): `month < currentMonth && !isPremium` lança `ForbiddenException` antes de `from`/`before` e antes de `findConfirmedInRange`. Unitário `summary.service.spec.ts` "gratuito pedindo mês anterior" confirma que `findConfirmedInRange` não é chamado e que a mensagem contém "premium". E2e `summary-premium.e2e-spec.ts` "gratuito + mês anterior: 403" confirma que `data` é `undefined` e que o corpo não tem `totalCents` nem `subtotalCents`. |
| CA5: premium expirado volta a ser barrado | atendido | `subscriptions.service.ts` `isPremium` usa `premium.ts` (`now < currentPeriodEnd`). E2e "premium expirado volta a ser barrado" retorna 403 sem `data`. Unitário `isPremium` cobre ACTIVE e CANCELED vigentes, ACTIVE vencida e sem assinatura. |
| CA5: mês corrente não consulta premium | atendido | Unitário `it.each([undefined,'2026-12'])` confirma `isPremium` não chamado. E2e "gratuito + mês corrente" retorna 200. |
| CA6: premium vê mês anterior no mesmo formato | atendido | E2e "premium ACTIVE + mês anterior" confere o `toEqual` completo: month, totalCents, cashDiscountCents, categories, stores. Há também o caso CANCELED com período vigente (RN19). O unitário confere o intervalo lido (novembro). |
| Mês futuro segue 400 sem consultar premium | atendido | Unitário "mês futuro segue 400" e e2e correspondente. |
| Escopo (só API; tela fica nas tarefas 4 a 6) | atendido | O diff não toca em `apps/web`. |

## Execução dos testes
- `npm test` no `apps/api`: 14 arquivos e 108 testes passaram. A saída tem um stack trace no log, mas sem falha.
- E2e `test/summary-premium` e `test/summary-month-param` no banco temporário `pyla_e2e_t3_conf`: 2 arquivos e 20 testes passaram. As migrations foram aplicadas com sucesso e o banco foi removido ao final. O `.env` não foi alterado.

## Apontamentos
Nenhum.

Observação não bloqueante: `summary-month-param.e2e-spec.ts` foi ajustado para tornar o usuário premium nos testes que leem meses passados. Isso decorre do CA5 e não é escopo inflado.
