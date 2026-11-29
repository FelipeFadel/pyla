# Decisões — Tarefa 7, rodada 1

Os dois pareceres vieram com apontamentos. As decisões abaixo foram tomadas pelo agente, seguindo o pedido do usuário ("siga as suas próprias recomendações e deixe anotado o que foi aceito e o que foi recusado"). O usuário pode reverter qualquer uma.

## Apontamentos bloqueantes

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Janela de cobrança dupla: `hasBlockingPayment` roda antes de `acquirePayLock`. A requisição B pode ler "sem pagamento", A grava o pagamento e solta a trava, B pega a trava e cobra de novo. O teste de concorrência não exerce essa janela | conformidade e código (os dois, de forma independente) | aceito | É a violação direta do CA6 ("não cobrar duas vezes"), e é um risco de dinheiro. Dois revisores independentes chegaram ao mesmo ponto. Correção: repetir `hasBlockingPayment` depois de adquirir a trava; se der positivo, liberar a trava e responder 409. Como o teste HTTP não força essa ordem, o teste novo é unitário, com repository falso que devolve "sem pagamento" na primeira checagem e "com pagamento" na segunda |
| 2 | O `finally` pode mascarar o erro original: se `releasePayLock` lançar, a exceção substitui a do gateway ou a da gravação, e a causa some do log | código | aceito | Esconder a falha original é o pior cenário justamente quando o cartão já foi cobrado e a gravação falhou: o erro que sobe seria só o da liberação. Correção: `try/catch` em volta da liberação, que registra o erro e não o propaga. Teste unitário: o gateway lança, a liberação também lança, e o erro propagado é o original |

## Sugestões do revisor de código (não entram na triagem do fluxo)

| # | Sugestão | Decisão | Justificativa |
| --- | --- | --- | --- |
| 3 | Liberar a trava comparando o valor de `payingSince` adquirido, para uma requisição lenta (acima de 30 s) não apagar a trava da seguinte | recusado | A janela de 30 s é três vezes o timeout de 10 s do gateway, então uma requisição ainda viva depois dela é improvável. Comparar o valor aumenta a superfície da mudança sem teste determinístico. Registrado como risco conhecido para o texto do PR |
| 4 | Comentário dizendo que o chamador valida a posse nos métodos que recebem só `orderId` | recusado | A posse é verificada por `findOrderByIdAndUser` na primeira linha do `payOrder`, e `countPaymentsByOrder` já segue o mesmo padrão. O comentário repetiria o código |
| 5 | O teste de concorrência não distingue 409 pela trava de 409 por pagamento já gravado | recusado | O teste novo do apontamento 1 (unitário) passa a exercer cada caminho separadamente, o que resolve a dúvida sem mexer no e2e |
