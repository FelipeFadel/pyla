# Decisões — Tarefa 2, rodada 2

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante e sem sugestão nova. O apontamento aceito na rodada 1 (módulo `subscriptions` lendo a tabela `Plan` direto) foi corrigido e confirmado pelo revisor de código.

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| — | Nenhum apontamento nesta rodada | conformidade e código | — | — |

## Observação do orquestrador (não é apontamento de revisor)

Depois da Tarefa 2, a suíte e2e **completa** passou a falhar de forma intermitente com `Worker exited unexpectedly`: um worker do Vitest morre no meio da execução e de 1 a 8 testes deixam de rodar. Nenhum teste falhou por asserção.

- Antes da Tarefa 2, com o banco livre: 0 falhas em 3 execuções completas.
- Depois da Tarefa 2: 5 execuções completas com a queda e 4 sem ela (316 de 316).
- O arquivo e2e novo, rodado sozinho, passou 8 de 8. O problema só aparece na suíte inteira, e a causa não foi identificada.
- Memória livre ao diagnosticar: 11,8 GB. `fileParallelism` já está desligado.

**Decisão:** seguir. O gate de cada tarefa é a suíte e2e completa verde. Se um worker cair, a suíte é repetida, e teste falhando por asserção nunca é aceito. Candidato a Issue de manutenção (fora do escopo da #7), junto com o isolamento dos e2e já apontado na #2.
