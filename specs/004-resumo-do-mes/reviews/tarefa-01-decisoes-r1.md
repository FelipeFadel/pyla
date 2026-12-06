# Decisões — Tarefa 1, rodada 1

Os dois pareceres vieram APROVADO, sem apontamento bloqueante.

Triagem delegada pelo usuário ao agente orquestrador ("faça suas próprias
correções caso seja extremamente necessário", "continue o fluxo autônomo até
terminar"). As decisões abaixo são do agente.

| # | Sugestão (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Mapeamento do item (`Number(quantity)`, preço, desconto) repetido no service e no mapper de compras | código | não aplicado | Só duas cópias de três campos; extrair helper agora seria refatoração fora da tarefa |
| 2 | `SummaryLine` e `SummaryLineDto` com o mesmo formato | código | não aplicado | Só tipo, sem efeito no comportamento |
| 3 | Ordem das linhas é a da inserção no `Map` | código | levar à tarefa 2 | A ordenação é o escopo da tarefa 2 (CA9) |
| 4 | `docs/architecture.md` §6 sem a linha do módulo `summary` | código | levar ao fechamento | A atualização da documentação é o Passo 4 do `/utf-issue`, ao fim das tarefas |

Observação sobre os testes: as falhas de e2e relatadas pelos revisores vieram de
execuções simultâneas no mesmo banco `pyla_e2e` (os dois revisores rodaram ao
mesmo tempo). Rodando sozinho, `test/summary test/purchases` passou 135 de 135,
duas vezes seguidas. Nas próximas tarefas, os revisores rodam e2e em bancos
separados.
