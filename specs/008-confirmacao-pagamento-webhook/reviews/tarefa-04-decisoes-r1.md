# Decisões — Tarefa 4, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não houve triagem obrigatória.

As linhas abaixo são as **sugestões** e observações dos pareceres. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo a autorização do usuário. O usuário pode reverter qualquer uma.

| # | Sugestão ou observação | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | O repository decide regra de estado (`canAdvancePayment`, `canTransitionOrder`) e devolve o `outcome` de negócio; a §2.1 pede a regra no service | código | recusado nesta Issue | A regra mora em uma só fonte (`payment-state.ts`), e a transação única exige que a checagem rode dentro do repository. Mover a regra para o service quebraria a atomicidade. Se as Tarefas 5 a 7 aumentarem os desvios, reavalia-se no auditor |
| 2 | `canTransitionOrder` antes do `updateMany` é redundante, pois o `updateMany` condicional já é a guarda real | código | recusado | Inofensivo e evita uma escrita a mais. Uma rodada 2 não compensa |
| 3 | A lógica de `processPayment` só é coberta pelo e2e | código | recusado | Coerente com o plano, que prova o comportamento pelo e2e. Não há ramificação sem teste |
| 4 | Corrida na primeira notificação: duas notificações simultâneas de um pagamento novo tentam o `payment.create` e a segunda estoura `P2002` | código (fora do escopo) | aceito, coberto pela Tarefa 5 | É exatamente a idempotência com concorrência (CA3). O plano prevê o teste com `Promise.all` na Tarefa 5, e o prompt dela inclui tratar o `P2002` como "já registrado" sem erro |
| 5 | Os `// TODO #37` e `#38` já têm número de Issue | código | aceito | Os números vêm da spec (#37 e #38 existem). A varredura final fica só para as duas Issues sem número |
