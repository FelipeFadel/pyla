# Decisões — Tarefa 5, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante.

As linhas abaixo são as **sugestões** do revisor de código e as observações do parecer. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo o pedido do usuário ("siga as suas próprias recomendações e deixe anotado o que foi aceito e o que foi recusado"). O usuário pode reverter qualquer uma.

| # | Sugestão ou observação | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Corrida na chave de idempotência: `countPaymentsByOrder` + `createPayment` não são atômicos. Dois cliques simultâneos geram a mesma chave e o segundo pode virar 500 por unicidade de `gatewayPaymentId` | código | aceito, adiado para a Tarefa 7 | É o mesmo problema do CA6 ("não cobrar duas vezes"), que a Tarefa 7 resolve com a guarda de 409. Entra no prompt da Tarefa 7, com um teste e2e de dois pagamentos simultâneos do mesmo pedido, que deve terminar com uma só chamada ao gateway e a outra resposta em 409 |
| 2 | Se `createPayment` falhar depois de a cobrança ter dado certo, o cartão foi cobrado e o `Payment` não ficou registrado | código | aceito, adiado para a #8 | A reconciliação ativa e o webhook (#8) são justamente o que recupera um pagamento sem registro. Fica anotado como premissa para a spec da #8 e para o texto do PR. Não exige mudança nesta Issue |
| 3 | Garantir no fechamento que o provider real do gateway está ligado no `SubscriptionsModule` | código (fora do escopo) | aceito, já atendido | `{ provide: PaymentGateway, useClass: MercadoPagoGateway }` está no módulo desde a Tarefa 4. O auditor final confere |
