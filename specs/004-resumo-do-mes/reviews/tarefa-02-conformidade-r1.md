# Parecer de Conformidade — Tarefa 2

**Veredito:** APROVADO

Rodei `npm test` em apps/api: 13 arquivos e 99 testes passaram. Rodei também `test:e2e` para `test/summary` e `test/purchases`, no banco temporário `pyla_e2e_t2_conf`: 10 arquivos e 147 testes passaram. O banco foi removido ao final e o `.env` não foi alterado. A saída do `npm test` mostrou um stack trace de vitest, mas todos os testes passaram.

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA9: ordem pela data da compra mais recente do mês, da mais nova para a mais antiga | atendido | `apps/api/src/summary/summary-order.ts` (sort por `lastDate` decrescente). `summary.service.ts` guarda a maior data de cada categoria e loja em `addTo`. Unitário em `summary-order.spec.ts`. E2E em `summary-month-param.e2e-spec.ts` ("ordena categorias e lojas...") |
| CA9: empate pelo nome em ordem alfabética | atendido | `summary-order.ts` compara com `normalizeName`. Unitário "empata a data pelo nome". E2E: Loja A antes de Loja C |
| CA9: "Desconto de caixa" por último | atendido, como a tarefa define | A API devolve `cashDiscountCents` à parte, fora das listas, então a linha não entra na ordenação. A tela o põe por último nas tarefas 4 a 6 |
| CA9: loja ausente (null) | atendido | Ordena pela própria data. No empate de data, o nome nulo vem depois dos nomes (`summary-order.ts`, teste de null). Isso não contraria a spec |
| CA10: compra de 31/08 e outra de 01/09 aparecem só no mês de cada uma, com `Clock` fixado | atendido | Os dois testes "31/08 e 01/09" e "mês corrente vem do fuso de Brasília" em `summary-month-param.e2e-spec.ts`. Com `now` em 01/09 01:00 UTC, o mês corrente resolve para 2026-08 e `month=2026-09` devolve 400. A janela do mês em `summary.service.ts` é `[from, before)` em UTC sobre `date`, que é só data. Isso é coerente com a compra gravada pela data informada |
| CA11: `month` mal formado devolve 400 com mensagem | atendido | `dto/summary-query.dto.ts` (`@Matches` em `^\d{4}-(0[1-9]|1[0-2])$`). O `it.each` cobre `2026-13`, `2026-1`, `2026-00`, `abc`, `2026-12-01`, string vazia e `26-12` |
| CA11: `month` futuro devolve 400 com mensagem | atendido | `summary.service.ts` (`month > currentMonth` lança `BadRequestException`). Testes "month futuro" e "month passado e o corrente: 200" |
| CA11: seta › desabilitada | fora desta tarefa | Cabe à tela (tarefas 4 a 6) |
| CA5: 403 para o gratuito em mês anterior | fora desta tarefa | Cabe à tarefa 3 |

## Apontamentos
Nenhum. Não encontrei escopo inflado nem bloqueio de plano (403) antecipado. O `month` sem parâmetro mantém o mês corrente.
