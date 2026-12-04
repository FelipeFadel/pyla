# Parecer de Conformidade — Tarefa 9

**Veredito:** APROVADO

Testes: rodei `cd C:\Users\USURIO~1\pyla && npm test -w apps/web` uma vez, pelo caminho curto. Resultado: 10 arquivos e 140 testes passaram, sem falha. Não rodei testes da API nem e2e. O Vitest imprimiu o caminho com acento (`C:/Users/Usuário/pyla/apps/web`) no cabeçalho, mas não houve o erro "failed to find the current suite".

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA13: com o pedido PENDING, a tela mostra "Estamos confirmando seu pagamento" | atendido | `PaymentProcessing.tsx` (título); teste "PENDING: mostra..." em `SubscriptionPayment.test.tsx` |
| CA13: consulta o pedido sozinha a cada poucos segundos (3 s) | atendido | `useOrderStatus.ts` (`POLLING_INTERVAL_MS = 3000`, `setInterval`). O teste com timers falsos confere que há 3 chamadas aos 2900 ms, 4 aos 3000 ms (GET `/subscription-orders/o1`) e 5 aos 6000 ms. |
| CA13: PAID mostra "Premium ativo" sem recarregar e para de consultar | atendido | `SubscriptionPage.tsx` (outcome `paid`, `ActiveNotice title="Premium ativo"`); `useOrderStatus.ts` faz `clearInterval`. O teste avança mais 15 s e as chamadas continuam em 4. |
| CA13: REFUSED mostra a recusa com "Tentar de novo" | atendido | `SubscriptionPage.tsx` (outcome `refused`, que reaproveita o aviso de recusa da #7). O teste confere o alert "Pagamento recusado", o botão "Tentar de novo" e que a consulta para. |
| Tarefa 9: 401 na consulta leva ao login | atendido | `getOrder` usa o `request` compartilhado, e o `useOrderStatus` para o intervalo no 401. O teste espera `location.assign('/login')` e que não haja mais consultas. |
| Abandono (spec, "A sessão expira com a tela de confirmação aberta") | atendido | Igual ao item do 401. |
| Erro de rede ou 5xx na consulta | atendido | O `catch` ignora o erro e tenta de novo no ciclo seguinte. Um teste cobre isso (TypeError e 502, depois PAID). |
| Frases proibidas da #7 | atendido | `semFrasesProibidas()` roda nos testes de PENDING e de PAID. O diff não introduz nenhuma frase proibida. |
| Teste prova o critério (API falsa e timers falsos) | atendido | O `fetch` é falso e usa `vi.useFakeTimers` com `advanceTimersByTimeAsync`. As asserções são sobre contagem de chamadas, URL, método e texto, e não testam só o mock. |
| CA14 e CA15 (Public Key e e-mail do pagador) | fora desta tarefa | São da Tarefa 10 e não foram cobrados. |

## Apontamentos
Nenhum.

Observações sem efeito no veredito:
- O `ActiveNotice` ganhou as props opcionais `title` e `message`, com os mesmos valores padrão de antes. É o mínimo para exibir "Premium ativo" e não é escopo inflado.
- Quando a consulta devolve `EXPIRED`, `onSettled` não muda a tela e o `useOrderStatus` para de consultar. A spec não define o comportamento da tela para `EXPIRED` (é da #37), então não é apontamento.
