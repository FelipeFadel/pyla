# Decisões — Tarefa 9, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não houve triagem obrigatória.

Verificação do orquestrador: o implementador relatou que, no caminho com acento (`c:\Users\Usuário\pyla`), o Vitest do web falha com "Vitest failed to find the current suite", e que pelo caminho curto (`C:\Users\USURIO~1\pyla`) funciona. O revisor de conformidade rodou o web pelo caminho curto: 10 arquivos e 140 testes passaram. Isso é uma causa provável das falhas "não reproduzíveis" do web nas Issues anteriores. Não foi investigada a fundo. Candidato a Issue de manutenção.

As linhas abaixo são as **sugestões** do revisor de código. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo a autorização do usuário. O usuário pode reverter qualquer uma.

| # | Sugestão | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Consultas sobrepostas (resposta lenta) poderiam disparar `onSettled` duas vezes; usar `settledOnce` ou `setTimeout` encadeado | código | recusado | Hoje a desmontagem da tela protege, e o revisor reconheceu isso. A consulta responde em milissegundos. Uma rodada 2 não compensa. Risco registrado |
| 2 | `EXPIRED` não tem destino na tela: ela fica em "Estamos confirmando" para sempre | código | aceito, adiado para a #37 | A expiração do pedido é da #37 (hoje o pedido não vira `EXPIRED`). O ramo da tela entra lá |
| 3 | Limite de tentativas ou mensagem de "demorando" se a consulta falhar para sempre | código | recusado | Refinamento fora da spec. O erro é engolido de propósito (CA13) |
| 4 | Registrar na arquitetura a exceção do contrato dos hooks (`data/loading/error/refetch`) | código | aceito, adiado | Entra na documentação do fechamento (Passo 4) |
| 5 | Região `aria-live` estável e gestão de foco na troca para "Premium ativo" | código | recusado nesta Issue | Os componentes já usam `role="status"`. Melhorar o anúncio por leitor de tela pede decisão de design transversal. Candidato a manutenção |
| 6 | `PaymentProcessing.tsx` teve só quebra de linha reformatada | código | recusado | Ruído mínimo |
