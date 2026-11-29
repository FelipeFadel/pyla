# Decisões — Tarefa 7, rodada 2

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. As duas correções aceitas na rodada 1 foram confirmadas pelos revisores.

Verificação do orquestrador antes da revisão: o implementador da rodada 2 avisou que não tinha lido o motivo da falha do teste 1 no RED. Por isso o orquestrador rodou o spec unitário novo contra o service da rodada 1 (a versão do índice) e confirmou que **os dois testes falham pelo motivo certo**: no primeiro, o `payOrder` resolveu e chegou ao gateway em vez de lançar 409; no segundo, subiu o erro `B` no lugar do `A`. O service corrigido foi restaurado sem diferença.

As linhas abaixo são as **sugestões** do revisor de código e as observações. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo o pedido do usuário. O usuário pode reverter qualquer uma.

| # | Sugestão ou observação | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | O teste 1 não confere que a releitura recebe `('o1', 'u1')`; uma asserção blindaria o filtro de dono | código | recusado | Aceitar exigiria uma terceira rodada, e **não existe rodada 3** no fluxo. O filtro de dono já é provado pelo e2e (pedido de outro usuário → 404) e o revisor confirmou por leitura que a releitura filtra `{ id, userId }`. Fica como melhoria futura |
| 2 | O teste 2 imprime o stack do `logger.error` na saída; mockar o `Logger` limparia o ruído | código | recusado | Cosmético e sem efeito sobre o que o teste prova; mesma razão do limite de rodadas. O log faz parte do comportamento que a correção 2 pediu |
| 3 | Depois da trava, o vencimento (`expiresAt`) não é checado de novo | código (fora do escopo) | recusado | A janela entre a checagem e a trava é de milissegundos, e o pedido vencido só deixa de ser pagável por regra de negócio, não por segurança financeira. O pagamento aprovado depois do prazo é tratado pela #8 |
| 4 | Se o gateway aprovar e `recordPayment` falhar, o pagamento fica cobrado sem registro local | código (fora do escopo) | aceito, adiado para a #8 | Já registrado na decisão 2 da Tarefa 5: a reconciliação ativa e o webhook (#8) recuperam o caso. Vai para o texto do PR como risco conhecido, junto com a comparação do valor de `payingSince` (recusada na r1) |
