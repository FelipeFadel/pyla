# Decisões — Tarefa 3, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. O índice `@@index([userId, status])`, aceito e adiado na Tarefa 1, foi entregue aqui e confirmado pelos dois revisores.

As linhas abaixo são as **sugestões** do revisor de código e a observação da conformidade. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo o pedido do usuário ("siga as suas próprias recomendações e deixe anotado o que foi aceito e o que foi recusado"). O usuário pode reverter qualquer uma.

| # | Sugestão ou observação | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Esgotadas as 3 tentativas da transação, o `P2034` sobe como 500 genérico; um 409 ou 503 em português seria mais honesto | código e conformidade | recusado nesta Issue | O retry já resolve o duplo clique (a segunda tentativa enxerga o pedido e devolve 200), e esgotar as três exige uma contenção anormal. Traduzir `P2034` mexe no filtro global de exceções, que é decisão transversal fora do plano da #7. Candidato a Issue de manutenção |
| 2 | O repository chama `isPremium`, e a §2.1 diz que a regra mora no service. Falta um comentário explicando o porquê | código | recusado | O plano aprovado já decide que a leitura e a criação ficam juntas numa transação `Serializable`, o que obriga a regra a rodar dentro dela. Uma rodada 2 inteira só para um comentário custa mais que o ganho. A justificativa fica registrada aqui |
| 3 | `for (let attempt = 1; ; attempt++)` mais legível com condição; o comentário "Tentativas extras" confunde, porque `MAX_ATTEMPTS = 3` é o total | código | recusado | Cosmético, sem efeito no comportamento, e o teste de concorrência cobre o retry. Corrigir de passagem sairia do escopo da tarefa |
