# Decisões — Tarefa 1, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não houve triagem obrigatória.

As linhas abaixo são as **sugestões** do revisor de código e as observações dos dois pareceres. Elas não entram na triagem do fluxo. A decisão de cada uma foi tomada pelo agente, seguindo o pedido do usuário ("siga as suas próprias recomendações e deixe anotado o que foi aceito e o que foi recusado"). O usuário pode reverter qualquer uma.

| # | Sugestão ou observação | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | `Payment` não tem `paidAt`, tem `statusDetail` e `createdAt`; o pedido tem `planId` e `priceCents`. A §5.1 e o ER da `architecture.md` ficam desatualizados nesses campos, além de `amount`/`amountCents` e `gatewayReference` | código e conformidade | aceito | A arquitetura precisa refletir o schema. Entra na atualização da §5.1 e do ER no fechamento da Issue (Passo 4), junto com as duas correções que o plano já previa. Não exige mexer no código desta tarefa |
| 2 | Falta índice em `SubscriptionOrder.userId`; as Tarefas 2 e 3 buscam o pedido pendente por usuário (`@@index([userId, status])`) | código | aceito, adiado | O índice só se justifica quando a consulta existir. Entra com uma migration própria na Tarefa 3, junto com a busca do pedido pendente (RN17). Abrir uma segunda rodada de implementação só por isso custa mais que o ganho |
| 3 | O comentário "Criação + 24h, calculado pelo Clock" no `schema.prisma` acopla o schema a uma classe da aplicação | código | recusado | O comentário é verdadeiro e registra de onde o prazo vem, que é uma decisão do plano. O custo de uma rodada 2 inteira para trocar um comentário não compensa. Sem efeito no comportamento |
| 4 | Os e2e limpam o banco com `deleteMany` global e quebram quando duas execuções compartilham o Postgres | código e conformidade | recusado nesta Issue | Fora do escopo da #7. Já foi apontado na revisão da Tarefa 3 da #2. É candidato a Issue de manutenção. Nesta Issue, os e2e rodam um por vez e os revisores não os rodam ao mesmo tempo |
