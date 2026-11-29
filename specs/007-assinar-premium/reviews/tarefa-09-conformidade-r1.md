# Parecer de Conformidade — Tarefa 9

**Veredito:** APROVADO

Rodei `npm test -w apps/web`: 9 arquivos e 125 testes passaram. O `npm run lint -w apps/web` rodou sem erros.

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1: planos ativos com nome e preço "R$ X,XX / mês", e dá para escolher um | atendido | `PlanCard.tsx:21-22` formata `plan.price` em reais, sem dividir por 100. `SubscriptionPage.tsx:63-88` lista os planos. `GET /plans/available` devolve `price: priceCents/100` (`plans.service.ts:85,126`). Teste: `SubscriptionPage.test.tsx:61-77`. |
| CA1: plano inativo não aparece | atendido (é da API) | O front só renderiza o que o endpoint devolve. |
| Referência visual: título "Assinatura Premium", frase de apresentação, os quatro benefícios do PRD | atendido | `SubscriptionPage.tsx:35-39` e `PlanCard.tsx:5-10`. O teste confere os quatro benefícios em cada cartão. |
| CA2: confirmar chama `POST /subscription-orders` com o planId e mostra o formulário de cartão no lugar do botão | atendido | `SubscriptionPage.tsx:16-27,73-85`. O `amount` do Brick vem de `order.priceCents / 100` (`CardForm.tsx:14`). Teste: `SubscriptionPage.test.tsx:96-108` confere método, corpo `{planId}`, presença do Brick e ausência do botão. |
| CA8: 200 com pedido pendente existente mostra o formulário | atendido | `createOrder` trata 201 e 200 do mesmo jeito (`subscriptionApi.ts:23`). Teste: `SubscriptionPage.test.tsx:110-117`. |
| CA7: 409 mostra o aviso "Já ativo", sem formulário | atendido | `ActiveNotice.tsx`, `SubscriptionPage.tsx:20,52`. Teste: `SubscriptionPage.test.tsx:131-141`. No `POST /subscription-orders`, o único 409 é "assinatura já ativa" (`subscriptions.service.ts:46-47`). |
| Frases proibidas ausentes | atendido | O código não contém nenhuma delas. `semFrasesProibidas()` cobre as seis frases e é chamado nos cenários de lista, vazio, erro, pedido criado, 409 e erro de criação. Não é chamado no teste do 200 existente nem no de carregamento, mas esses não renderizam texto novo que pudesse conter as frases. |
| Escopo (envio do pagamento, Processando/Recusado, `.env.example`) | fora desta tarefa | O handler vazio em `SubscriptionPage.tsx:29-31` cita a Tarefa 10. |
| `package-lock.json` só com a dependência | atendido | O diff tem +20 linhas, só `@mercadopago/sdk-react` 1.2.0 e a transitiva `@mercadopago/sdk-js` 0.0.3, mais a entrada em `apps/web` no lock. O `package.json` do web ganhou só `@mercadopago/sdk-react`. |
| Rota `/assinatura` e link na Home | atendido | `routes.tsx` e `HomePage.tsx`. O link na Home aparece para qualquer usuário autenticado. A spec não o proíbe e o plano o prevê. |

## Apontamentos
Nenhum.

Observação não bloqueante: o 409 é tratado como "já ativo" sem olhar a mensagem. Isso está correto hoje, porque a API só devolve 409 nesse caso nesta rota.
