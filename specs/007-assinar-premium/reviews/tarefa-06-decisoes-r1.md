# Decisões — Tarefa 6, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante.

As linhas abaixo são as **sugestões** do revisor de código. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo o pedido do usuário ("siga as suas próprias recomendações e deixe anotado o que foi aceito e o que foi recusado"). O usuário pode reverter qualquer uma.

| # | Sugestão | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | `'rejected'` aparece como literal solto no repository; reaproveitar uma constante ou união de tipos do gateway | código | recusado | Sem prejuízo concreto, como o próprio revisor registrou. O status é texto do Mercado Pago, gravado como `string` de propósito (`Payment.status`), e criar um tipo compartilhado entre repository e gateway é refatoração fora do critério desta tarefa |
| 2 | Falta teste da guarda de estado final: pedido já REFUSED recebendo outro `rejected` | código | aceito, coberto pela Tarefa 7 | A guarda só é alcançável pela API depois que a Tarefa 7 passa a responder 409 para pedido fora de PENDING. É lá que o teste nasce (CA10, "pedido que não está pendente"), sem abrir uma rodada 2 aqui |
