# Decisões — Tarefa 9, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante.

Verificação do orquestrador: o revisor de código relatou que `npm test -w apps/web` a partir da raiz falhou nos 9 arquivos ("Vitest failed to find the current suite"). O orquestrador rodou o mesmo comando antes dos revisores (125 de 125) e de novo depois, sem nenhum outro processo (125 de 125), e confirmou que existe uma única instalação do `vitest` (`node_modules/vitest` na raiz, sem cópia aninhada no `apps/web`). A hipótese mais provável é a coincidência de três execuções do Vitest ao mesmo tempo no mesmo workspace (os dois revisores e a rodada do orquestrador), disputando os arquivos temporários do Vite. Não foi provado. **Classificação: não reproduzível**; se voltar a aparecer isoladamente, vira Issue de manutenção.

As linhas abaixo são as **sugestões** do revisor de código. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo o pedido do usuário. O usuário pode reverter qualquer uma.

| # | Sugestão ou observação | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | `initMercadoPago` lê `VITE_MP_PUBLIC_KEY` sem tipo; se faltar, a falha só aparece dentro do Brick. Tipar em `ImportMetaEnv` e criar o `.env.example` | código | aceito, coberto pela Tarefa 10 | O `.env.example` do web já é item da Tarefa 10 (CA11). Entra no prompt dela: criar o `.env.example` e tipar a variável se o projeto tiver o arquivo de tipos do Vite. O teste da Tarefa 10 confere que o Brick é iniciado com a variável |
| 2 | O teste importa `jsonResponse`/`stubFetch` de `auth/pages/testHelpers` (helper de outra feature) | código | recusado | O `routes.test` já faz o mesmo; só com um terceiro consumidor vale mover para `shared/`. Mexer agora aumenta o diff sem ganho |
| 3 | `useAvailablePlans` repete o formato de `usePlans`; `refetch` zera `data` | código | recusado | Dois casos ainda não justificam abstrair, como o próprio revisor concluiu |
| 4 | Depois do 409, `alreadyActive` nunca volta a `false` até recarregar | código | recusado | É coerente com o caso: uma assinatura ativa não deixa de existir na mesma sessão. Só informativo |
| 5 | `handleCardSubmit` vazio e `async`: quando o envio for implementado, o handler precisa tratar erro e rejeitar para o Brick mostrar a falha | código | aceito, coberto pela Tarefa 10 | É exatamente o trabalho da Tarefa 10. Entra no prompt dela como requisito: erro de envio rejeita a promise do `onSubmit` |
| 6 | `npm test -w apps/web` da raiz falha para todo o workspace | código (fora do escopo) | recusado, não reproduzível | Ver a verificação do orquestrador acima |
