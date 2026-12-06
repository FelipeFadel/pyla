# Decisões — Tarefa 5, rodada 1

Os dois pareceres vieram APROVADO, sem apontamento bloqueante.

Triagem delegada pelo usuário ao agente orquestrador ("faça suas próprias
correções caso seja extremamente necessário", "continue o fluxo autônomo até
terminar"). As decisões abaixo são do agente.

| # | Sugestão (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Foco do teclado se perde quando › fica desabilitada ao chegar ao mês corrente | código | não aplicado | Nenhum critério exige; o usuário volta ao foco com Tab. Fica registrado como melhoria de acessibilidade |
| 2 | Troca de mês e convite sem `aria-live` | código | não aplicado | Nenhum critério exige; só "Carregando…" tem `role="status"` |
| 3 | Indireção `requestKey = month ?? ''` no `useSummary` | código | não aplicado | Organização interna, sem efeito no comportamento |
| 4 | `offset` e `currentMonth` juntos geram o mês exibido; borda na virada do mês com a página aberta | código | não aplicado | Caso raro e inofensivo: ao voltar ao mês corrente a busca se refaz |
| 5 | Faltam testes de resposta obsoleta e de ‹ desabilitada antes da primeira carga | código | não aplicado | O mecanismo existe e a revisão o conferiu no código; teste extra fica como melhoria |
| 6 | `formatMonthTitle` ficou em `features/summary/monthFormat.ts`, não em `shared/format` | código | registrado | Não há segundo uso fora da feature; a decisão da tarefa 4 previa mover ao surgir um |
