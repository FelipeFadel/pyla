# Decisões — Tarefa 2, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não houve triagem obrigatória.

Verificação do orquestrador: o revisor de código disse que o `apps/api/.env` local não tem `MP_WEBHOOK_SECRET`. O orquestrador conferiu só a presença do nome com valor (sem ler o valor): `MP_WEBHOOK_SECRET` e `MP_ACCESS_TOKEN` estão preenchidos. A observação não procede, e a API local sobe.

As linhas abaixo são as **sugestões** do revisor de código e as observações. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo a autorização do usuário. O usuário pode reverter qualquer uma.

| # | Sugestão ou observação | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Mensagem no `GatewayUnavailableError` quando `transaction_amount` não é número | código | recusado | Diagnóstico futuro, sem efeito no comportamento. Uma rodada 2 inteira não compensa |
| 2 | Remover `createCardPaymentCalls` e `cardPaymentResult` do `FakePaymentGateway` se nenhuma tarefa os usar | código | aceito, adiado | Decide-se no fim da #8: se as Tarefas 3 a 7 não usarem, o auditor ou a manutenção limpam |
| 3 | Conferir a mensagem do erro no teste de 5xx do `getPayment` | código | recusado | Cobertura opcional, e o tipo do erro já é provado |
| 4 | Marcar como resolvida a pendência 6 da §7.1 da arquitetura (endpoint de consulta do pagamento) | código (fora do escopo) | aceito, adiado | Entra na documentação do fechamento (Passo 4) |
