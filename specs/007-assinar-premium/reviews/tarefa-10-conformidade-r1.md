# Parecer de Conformidade — Tarefa 10

**Veredito:** APROVADO

Rodei `npm test -w apps/web`: 10 arquivos e 135 testes passaram. `npm run lint -w apps/web` terminou sem erros. Não rodei nada em apps/api.

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA3 (front): token e dados do pagador vão para `POST /subscription-orders/:id/payments`, sem valor | atendido | `apps/web/src/features/subscription/api/subscriptionApi.ts`, função `payOrder`, monta só `token`, `paymentMethodId`, `issuerId` (opcional) e `payer`. O teste "envia o token e o pagador mapeados" faz `toEqual` no corpo. O `formData` do mock traz `transaction_amount: 1`, e o corpo não o leva. O teste também confere `not.toMatch(/amount\|valor\|price/i)`. O teste "omite issuerId" cobre o caso opcional. |
| CA4: recusa informa e "Tentar de novo" cria pedido novo | atendido | `SubscriptionPage.tsx`, `renderOrder`: `onAction` chama `handleSubscribe`, que chama `createOrder`. O teste REFUSED confere o aviso, o POST `/subscription-orders` com `{planId}`, o novo pedido `o2` e o pagamento seguinte em `/o2/payments`. |
| CA5: PENDING mostra "Processando pagamento", sem "aprovado" nem "premium" prometido | atendido | `PaymentProcessing.tsx` diz que o premium só é liberado após a confirmação e que o usuário segue no plano gratuito. O teste confere o texto, a ausência de `/aprovado\|você é premium\|já é premium/i` e que o formulário some. Nada concede premium na tela. |
| CA9: 502 mantém formulário e pedido, mostra a mensagem da API, onSubmit rejeita | atendido | `handleCardSubmit` define `submitError` e faz `throw failure`. O teste confere o alerta com a mensagem, o Brick ainda presente, `brick.resultado` com a mensagem de rejeição e uma nova tentativa que funciona. A falha de rede tem teste equivalente. |
| CA11: `.env.example` com `VITE_MP_PUBLIC_KEY=` sem valor; sem Access Token no front | atendido | `apps/web/.env.example` lista a variável sem valor. O teste de `initMercadoPago` confere a chave vinda do ambiente. O teste de varredura usa `import.meta.glob` com guarda `>10` arquivos. O grep manual confirma que só o próprio teste cita o nome, e ele o monta concatenado. |
| Frases proibidas ausentes | atendido | `semFrasesProibidas()` roda nos estados processando, recusado, 502 e 409. O estado "formulário" não é checado, mas o texto dele é da Tarefa 9. |
| Tipagem Vite (`vite-env.d.ts`) | atendido | Aceita na Tarefa 9, decisão item 1. |

## Apontamentos
Nenhum bloqueante.

Observação não bloqueante: o tratamento de 404 e 409 com "Começar de novo" não está no texto da Tarefa 10. Ele decorre de CA10, que é do servidor, e a tela só exibe a mensagem da API. Não é inflação de escopo relevante.
