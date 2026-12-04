# Decisões — Tarefa 3, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não houve triagem obrigatória.

As linhas abaixo são as **sugestões** e observações dos pareceres. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo a autorização do usuário. O usuário pode reverter qualquer uma.

| # | Sugestão ou observação | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | O controller usa `Record<string, unknown>` e `unknown` em vez de DTO de query e corpo, contra a regra "todo corpo, query e parâmetro tem DTO" da §2.1 | código | aceito, adiado | O desvio é necessário: com `forbidNonWhitelisted` global, um campo extra do gateway daria 400 antes de gravar o evento. A exceção entra na `architecture.md` no fechamento (Passo 4) |
| 2 | Limitar o tamanho de `type` e de `payload` gravados, ou rate limit, por ser rota pública | código | recusado nesta Issue | Fora do escopo da #8: depende de uma decisão transversal (rate limit na API). O limite padrão de corpo do Express já vale. Candidato a Issue de manutenção |
| 3 | `type` ausente com assinatura válida vira `unknown` e `IGNORED`; vale um teste | código | recusado | Coerente com a spec e coberto pelo caminho de `type` diferente de `payment`. Teste extra seria cosmético |
| 4 | Teste e2e de `x-signature` malformado | código | recusado | O unitário cobre o cabeçalho malformado, incluindo `v1` de tamanho errado sem lançar. A tarefa pede e2e curtos |
| 5 | O helper `nadaMudou` do e2e assume banco limpo e pode falhar se outra suíte deixar dados | conformidade | recusado | Padrão herdado dos e2e do repositório, que já rodam em série com limpeza. O isolamento dos e2e já é candidato a Issue de manutenção desde a #2 |
| 6 | Unitário não cobre `ts` no futuro além de 5 minutos | código | recusado | O `Math.abs` trata o caso, e o teste cobre o limite no passado. Ganho pequeno |
| 7 | O `// TODO` da premissa da reconciliação precisa entrar na varredura final | código | aceito | Combinado com o usuário: os TODOs das duas premissas sem número entram numa varredura final, quando os números das Issues existirem |
