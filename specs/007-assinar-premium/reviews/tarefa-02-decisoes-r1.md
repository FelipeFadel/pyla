# Decisões — Tarefa 2, rodada 1

Conformidade veio **APROVADO**. O parecer de código trouxe 1 apontamento bloqueante e 7 sugestões.

As decisões abaixo foram tomadas pelo agente, seguindo o pedido do usuário ("siga as suas próprias recomendações e deixe anotado o que foi aceito e o que foi recusado"). O usuário pode reverter qualquer uma.

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | O repository de `subscriptions` lê a tabela `Plan` direto, contornando o módulo `plans` (arquitetura §2.1). A regra "plano ativo" passa a existir em dois lugares | código | aceito | A §2.1 é explícita e o plano aprovado não autoriza a leitura direta. O risco é real: se a regra de plano contratável mudar, o pedido seria criado com a regra antiga. A correção é pequena: `PlansService.findActiveById`, exportado pelo `PlansModule` e usado pelo `SubscriptionsService` |

| # | Sugestão | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 2 | `SubscriptionOrderDto` só tem `@ApiProperty` em `status`; os outros campos ficam sem decorator | código | aceito | A documentação viva da API é o contrato (§2.2). Vai junto com a correção do #1, no mesmo arquivo de DTO, sem custo de rodada extra |
| 3 | `status: string` no DTO de resposta, em vez do enum do Prisma | código | aceito | Junto com o #2: usar o enum evita que os valores listados à mão divirjam do schema |
| 4 | Conferir a versão de `@IsUUID` com o DTO de `plans` | código | aceito | Verificação de uma linha, no mesmo DTO. Alinha com o padrão existente |
| 5 | `limpar()` do e2e apaga tabelas inteiras e depende da execução em série | código | recusado | Padrão herdado do repositório, não deste diff. Já é candidato a Issue de manutenção desde a #2 |
| 6 | Dois casos de 400 (campo extra e `planId` ausente) no mesmo `it` | código | recusado | Cosmético. Cada caso tem a própria asserção e o ganho de diagnóstico não justifica mexer no teste |
| 7 | O teste de 401 envia `{}` como corpo | código | recusado | Inofensivo, o guard barra antes da validação. Sem efeito sobre o que o teste prova |
| 8 | Comentário no mapeamento order → resposta explicando que `userId` fica de fora | código | recusado | O DTO de resposta já deixa `userId` de fora; o comentário repetiria o código |
| 9 | `Clock` declarado como provider em cada módulo; criar um `ClockModule` compartilhado | código (fora do escopo) | recusado nesta Issue | Fora do escopo da #7. Candidato a Issue de manutenção se aparecer um terceiro uso |
