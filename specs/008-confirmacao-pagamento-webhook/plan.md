# Plano — Issue #8

## Decisões técnicas

- **Quem decide o status:** o servidor, pela consulta ao gateway. O corpo do webhook só traz o tipo e o `data.id`. Status, valor e `external_reference` saem de `GET /v1/payments/{id}`, nunca da notificação. O navegador não decide nada.
- **Schema (uma migration, Tarefa 1):** só `WebhookEvent`, como registro de tudo o que chega.
  - Campos: `id`, `type`, `gatewayPaymentId?`, `signatureValid Boolean`, `payload Json`, `outcome` (texto: `SIGNATURE_INVALID`, `ACTIVATED`, `REFUSED`, `PENDING`, `CANCELED_AT_PERIOD_END`, `IGNORED`, `UNKNOWN_ORDER`, `DIVERGENT`, `GATEWAY_ERROR`) e `receivedAt`.
  - Sem relação com outras tabelas (§5.1), porque registra também o pedido desconhecido e a assinatura inválida.
  - **Sem unicidade no evento.** A idempotência (RN18) vem do estado, e não de um id de evento: `Payment.gatewayPaymentId` já é único, e o efeito só acontece quando o pedido passa de `PENDING` para `PAID` por um `updateMany ... where status = PENDING` (conta 1 só uma vez, mesmo com duas notificações simultâneas). A §2.1 e o ER da arquitetura são ajustados no fechamento (Passo 4).
- **Regras puras** (`apps/api/src/subscriptions/`), testadas sem banco:
  - `addCalendarMonth(date, 1)`: 31/01 vira 28/02 (ou 29 em ano bissexto), sem estourar o mês.
  - Máquina de estados do pagamento: `pending`/`in_process` (0) → `approved`/`rejected`/`cancelled` (1) → `refunded`/`charged_back` (2). Só avança, nunca regride.
  - Transições do pedido: `PENDING → PAID`, `PENDING → REFUSED`. Estados finais (`PAID`, `REFUSED`, `EXPIRED`) não voltam.
- **Webhook** (`POST /webhooks/mercadopago`, `@Public()`, módulo `subscriptions/`):
  - A assinatura é verificada **antes de qualquer leitura de estado**, sem o SDK (a porta do gateway já é `fetch` nativo). Manifesto `id:{data.id};request-id:{x-request-id};ts:{ts};`, com `data.id` da query string, em minúsculas se tiver letras. HMAC-SHA256 com `MP_WEBHOOK_SECRET`, comparado com `timingSafeEqual` depois de conferir o tamanho. `ts` fora de 5 minutos é recusado.
  - Assinatura inválida: 401, sem consulta ao gateway, e o evento é gravado com `signatureValid: false`.
  - Só `type=payment` é processado. Outros tipos viram evento `IGNORED` com 200.
  - Resposta rápida: o processamento é todo na própria requisição, sem fila (fora de escopo).
- **Ativação:** numa `$transaction`, grava o `Payment` (cria se ainda não existir, ligando pelo `external_reference`, o que também recupera um pagamento cobrado e não registrado), faz o `updateMany` do pedido e, só se contou 1, faz o `upsert` da `Subscription` por `userId` (`ACTIVE`, plano e preço do pedido, `currentPeriodEnd = addCalendarMonth(now, 1)`, `cancelAtPeriodEnd false`).
- **Valor:** o pagamento é aprovado só se o valor consultado (em centavos) for igual a `order.priceCents`. Divergente não ativa e fica registrado.
- **Estorno e falha:** `refunded`/`charged_back` de um pagamento aprovado põe a assinatura em `CANCELED` com `cancelAtPeriodEnd true` e mantém `currentPeriodEnd`. O `isPremium` da #7 já trata `CANCELED` com período em curso.
- **Gateway fora na consulta:** a porta lança `GatewayUnavailableError`, que vira 502 pelo filtro global. O Mercado Pago reenvia.
- **Public Key e e-mail pela API:**
  - Rota autenticada `GET /payment-config` devolve `{ publicKey }`, lida de `MP_PUBLIC_KEY` (variável obrigatória nova, valor fictício no CI, nome nos `.env.example`).
  - `VITE_MP_PUBLIC_KEY` sai do front.
  - O DTO de pagamento perde `payer.email`: o servidor usa o e-mail da conta, lido pelo serviço de usuários (não direto da tabela). O Brick recebe `initialization.payer.email` do usuário logado.
- **Consulta do pedido:** `GET /subscription-orders/:id`, só do dono (404 para outro), com o DTO de pedido que já existe.
- **Tela:** a página consulta o pedido a cada 3 s enquanto ele está `PENDING` depois do pagamento, e para ao ficar `PAID` ou `REFUSED`. Texto "Estamos confirmando seu pagamento" e "Premium ativo".
- **Testes:** nenhum chama o Mercado Pago. O gateway é falso, a assinatura é montada no teste com o mesmo segredo, como o Mercado Pago faria.
- **TODOs da spec (seção "Assume que"):** um `// TODO #<issue>` por premissa. Os números das duas Issues a abrir (reconciliação e manutenção) vêm do usuário antes da Tarefa 3. Os `// TODO #8` que a #7 deixou em `subscriptions.service.ts` e `subscriptions.repository.ts` são removidos na Tarefa 4, porque a premissa se cumpre aqui.
- **Fora daqui:** reconciliação ativa, expiração, cancelar pedido e "aguardando" (#37), renovação (#38).

## Tarefas

- [x] **Tarefa 1 — Regras puras e o registro de eventos**
  - Cobre: base para CA1, CA3, CA6 e CA7 (passo técnico)
  - Teste primeiro: testes unitários. `addCalendarMonth` dá 28/02 para 31/01, 29/02 em ano bissexto e 30/04 para 30/03. A máquina de estados aceita `in_process → approved` e `approved → refunded`, e recusa `approved → in_process` e qualquer saída de um estado final do pedido. Falham porque as funções não existem. A migration entra junto, sem teste próprio além do build e do `prisma validate`.
  - Arquivos previstos: `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/<data>_add_webhook_event/`, `apps/api/src/subscriptions/payment-state.ts`, `payment-state.spec.ts`, `period.ts`, `period.spec.ts`

- [x] **Tarefa 2 — Consultar o pagamento no gateway e configurar o segredo**
  - Cobre: base para CA1, CA9 (passo técnico) e CA11 (configuração)
  - Teste primeiro: teste unitário do `MercadoPagoGateway` com `fetch` falso. `getPayment('123')` chama `GET /v1/payments/123` com `Authorization: Bearer <token>` e devolve `{ gatewayPaymentId, status, statusDetail, amountCents, externalReference }`, com `transaction_amount` em reais convertido para centavos sem erro de ponto flutuante (19.9 → 1990). 404 do gateway vira `PaymentNotFoundError`. 5xx, erro de rede e timeout lançam `GatewayUnavailableError`, e o token não aparece na mensagem. Mais um teste de `validateEnv`: sem `MP_WEBHOOK_SECRET`, a API não sobe. Falham porque nada disso existe.
  - Arquivos previstos: `apps/api/src/subscriptions/gateway/payment-gateway.ts`, `mercado-pago.gateway.ts`, `mercado-pago.gateway.spec.ts`, `apps/api/src/config/env.validation.ts`, o teste de config, `apps/api/.env.example`, o workflow de CI (valor fictício), o gateway falso dos e2e

- [x] **Tarefa 3 — Rota pública do webhook que recusa assinatura inválida**
  - Cobre: CA2, CA11 (API)
  - Teste primeiro: teste unitário da verificação (manifesto correto, `data.id` em minúsculas, segredo errado, `ts` com mais de 5 minutos, `v1` de tamanho errado sem lançar erro) e e2e de `POST /webhooks/mercadopago`. Sem `x-signature`, com segredo errado e com `ts` vencido, responde 401, o gateway falso recebe zero chamadas, nenhum pedido ou assinatura muda e um `WebhookEvent` fica gravado com `signatureValid: false`. Com assinatura válida e `type` diferente de `payment`, responde 200 e grava `IGNORED`. A rota responde sem sessão (é `@Public()`), enquanto as outras seguem fechadas. Falham porque a rota não existe. Aqui entra o `// TODO` da premissa da reconciliação.
  - Arquivos previstos: `apps/api/src/subscriptions/webhook-signature.ts`, `webhook-signature.spec.ts`, `webhooks.controller.ts`, `webhooks.service.ts`, `subscriptions.repository.ts`, `subscriptions.module.ts`, `apps/api/test/webhooks-signature.e2e-spec.ts`

- [x] **Tarefa 4 — Pagamento aprovado ativa o pedido e a assinatura**
  - Cobre: CA1
  - Teste primeiro: e2e com notificação assinada e o gateway falso devolvendo `approved` com o `external_reference` do pedido e o valor certo. O pedido vira `PAID`, a assinatura fica `ACTIVE` com o plano e o preço do pedido e `currentPeriodEnd` de 1 mês de calendário a partir do relógio fixo, e o gateway foi consultado com o `data.id` da URL. Também com: pagamento que estava `in_process`, pedido vencido (relógio +25h) e usuário com assinatura vencida ou cancelada, que reaproveita a mesma linha (uma só `Subscription`). O webhook responde 200 sem sessão. Falha porque a Tarefa 3 só registra. Remove os dois `// TODO #8` da #7 e coloca os `// TODO` das premissas do pedido vencido e do período único.
  - Arquivos previstos: `apps/api/src/subscriptions/webhooks.service.ts`, `subscriptions.repository.ts`, `subscriptions.service.ts`, `apps/api/test/webhooks-approved.e2e-spec.ts`

- [x] **Tarefa 5 — A mesma notícia duas vezes e a notícia atrasada**
  - Cobre: CA3, CA6
  - Teste primeiro: e2e. A mesma notificação enviada em sequência e com `Promise.all` deixa um só `Payment`, o pedido `PAID` e um só período (o `currentPeriodEnd` da segunda não avança). As duas respostas são 2xx. Uma notificação `in_process` depois de o pedido estar `PAID` não altera nada e fica `IGNORED`. Uma aprovação para um pedido já `REFUSED` não ativa nada e fica `IGNORED`. Falha porque a Tarefa 4 não distingue a segunda vez. Aqui entra o `// TODO` da premissa do pagamento aprovado em pedido já recusado.
  - Arquivos previstos: `apps/api/src/subscriptions/webhooks.service.ts`, `subscriptions.repository.ts`, `apps/api/test/webhooks-idempotency.e2e-spec.ts`

- [x] **Tarefa 6 — Recusado, em análise e estorno**
  - Cobre: CA4, CA5, CA7
  - Teste primeiro: e2e com o gateway falso. `rejected` e `cancelled` com o pedido `PENDING` deixam o pedido `REFUSED` e a pessoa gratuita (`isPremium` falso). `in_process` e `pending` deixam o pedido `PENDING`, sem assinatura, com evento gravado. `refunded` e `charged_back` de um pedido `PAID` põem a assinatura em `CANCELED` com `cancelAtPeriodEnd true` e mantêm o período, e `isPremium` continua verdadeiro até `currentPeriodEnd` e falso depois. O pedido continua `PAID`. Falha porque a Tarefa 4 só trata `approved`.
  - Arquivos previstos: `apps/api/src/subscriptions/webhooks.service.ts`, `subscriptions.repository.ts`, `apps/api/test/webhooks-statuses.e2e-spec.ts`

- [x] **Tarefa 7 — Pedido desconhecido, valor divergente e gateway fora**
  - Cobre: CA8, CA9, CA10
  - Teste primeiro: e2e com o gateway falso. `PaymentNotFoundError` e um `external_reference` que não é de nenhum pedido respondem 200, gravam `UNKNOWN_ORDER` e não mudam nada. Aprovado com valor diferente de `order.priceCents` deixa o pedido `PENDING`, sem assinatura, e grava `DIVERGENT`. `GatewayUnavailableError` na consulta responde 502 no formato da §2.1, grava `GATEWAY_ERROR` e não muda nada. Depois, o mesmo aviso com o gateway de volta ativa normalmente. Falha porque hoje esses casos viram 500 ou ativam.
  - Arquivos previstos: `apps/api/src/subscriptions/webhooks.service.ts`, `apps/api/test/webhooks-unhappy.e2e-spec.ts`

- [x] **Tarefa 8 — API de apoio à tela: consultar o pedido, Public Key e e-mail da conta**
  - Cobre: CA12, CA14 (API), CA15 (API)
  - Teste primeiro: e2e. `GET /subscription-orders/:id` devolve o pedido do dono, 404 para o de outro usuário e 401 sem sessão. `GET /payment-config` devolve só `{ publicKey }` (a do `MP_PUBLIC_KEY`), exige sessão e não traz o Access Token nem o segredo do webhook. `POST /subscription-orders/:id/payments` com `payer.email` no corpo responde 400, e o gateway falso recebe o e-mail da conta logada. Falham porque a consulta e a rota não existem e o DTO ainda aceita o e-mail. `MP_PUBLIC_KEY` entra em `REQUIRED_VARIABLES`, no CI e nos `.env.example`.
  - Arquivos previstos: `apps/api/src/subscriptions/subscriptions.controller.ts`, `subscriptions.service.ts`, `subscriptions.repository.ts`, `dto/pay-order.dto.ts`, `apps/api/src/config/env.validation.ts` e o teste, `apps/api/.env.example`, o workflow de CI, `apps/api/test/subscription-orders-read.e2e-spec.ts`, os e2e da #7 que enviam `payer.email`

- [x] **Tarefa 9 — Tela que confirma o pagamento sozinha**
  - Cobre: CA13
  - Teste primeiro: teste de página com API falsa e timers falsos. Depois do pagamento com `PENDING`, a tela mostra "Estamos confirmando seu pagamento" e consulta o pedido a cada 3 s. Quando a consulta devolve `PAID`, mostra "Premium ativo" sem recarregar e para de consultar. Quando devolve `REFUSED`, mostra a recusa com "Tentar de novo". Um 401 na consulta leva ao login. Falha porque a tela hoje não consulta nada.
  - Arquivos previstos: `apps/web/src/features/subscription/` (`api/`, `components/PaymentProcessing.tsx`, `pages/SubscriptionPage.tsx`), os testes da página

- [x] **Tarefa 10 — Public Key e e-mail da conta no formulário de cartão**
  - Cobre: CA14 (front), CA15 (front)
  - Teste primeiro: teste de página com o Brick mockado. A Public Key vem de `GET /payment-config`, e o Brick é iniciado com ela. O Brick recebe `initialization.payer.email` com o e-mail do usuário logado. O envio do pagamento não leva `payer.email`. Nenhum arquivo de `apps/web/src` menciona `VITE_MP_PUBLIC_KEY`, `MP_ACCESS_TOKEN` nem `MP_WEBHOOK_SECRET`. Falha porque a chave ainda vem da variável do front.
  - Arquivos previstos: `apps/web/src/features/subscription/` (`api/`, `components/CardForm.tsx`), `apps/web/.env.example`, os testes da página

- [x] **Tarefa 11 — O `ts` da assinatura em segundos**
  - Cobre: CA2 (a tolerância de 5 minutos) e destrava o CA1 com o gateway de verdade
  - Contexto: o Mercado Pago em sandbox envia `ts` em segundos (10 dígitos). A verificação o lia como milissegundos e recusava com 401 toda notificação real. A documentação mostra os dois formatos.
  - Teste primeiro: teste unitário da verificação. Um `ts` em segundos dentro da tolerância é aceito, e um em segundos com mais de 5 minutos é recusado. O `ts` em milissegundos continua valendo. Falha porque hoje o `ts` em segundos é sempre recusado. A conversão vale só para a conta da tolerância: o manifesto do HMAC usa o `ts` como veio. Mais um e2e de `POST /webhooks/mercadopago` com `ts` em segundos, que responde 200.
  - Arquivos previstos: `apps/api/src/subscriptions/webhook-signature.ts`, `webhook-signature.spec.ts`, `apps/api/test/webhooks-signature.e2e-spec.ts`

- [x] **Tarefa 12 — Rastro das premissas #40 e #41**
  - Cobre: seção "Assume que" da spec, premissas 1 (reconciliação ativa, #40) e 4 (pagamento aprovado em pedido recusado ou expirado, #41) (passo técnico)
  - Teste primeiro: não há teste novo, porque são só dois comentários e o comportamento não muda. A prova é que os testes unitários e o lint continuam passando e que o diff não tem linha de código alterada.
  - Arquivos previstos: `apps/api/src/subscriptions/webhooks.service.ts` (`// TODO #40` e `// TODO #41`, cada um onde a premissa vale)

- [x] **Tarefa 13 — O webhook que chega antes da resposta da cobrança**
  - Cobre: CA3 (nenhum registro duplicado), pendência da auditoria final
  - Contexto: se o webhook gravar o `Payment` antes de `payOrder` receber a resposta da cobrança, `recordPayment` estoura a unicidade de `gatewayPaymentId` e a pessoa, já cobrada, vê erro.
  - Teste primeiro: e2e de `POST /subscription-orders/:id/payments` em que o gateway falso entrega o webhook assinado antes de devolver o resultado da cobrança. A requisição responde com sucesso e o `orderStatus` atual, há um só `Payment`, o status dele não regride e a trava de pagamento é liberada. Falha porque hoje a segunda gravação estoura.
  - Arquivos previstos: `apps/api/src/subscriptions/subscriptions.repository.ts`, um e2e em `apps/api/test/`

- [x] **Tarefa 14 — O mês de premium conta da aprovação**
  - Cobre: CA1 ("a partir da aprovação"), pendência da auditoria final
  - Contexto: hoje o período é calculado do momento do processamento do webhook.
  - Teste primeiro: teste unitário do `MercadoPagoGateway`, em que `getPayment` devolve a data de aprovação informada pelo gateway (`date_approved`, a conferir na documentação), e e2e do webhook, em que um pagamento aprovado dias antes do relógio fixo gera `currentPeriodEnd` de 1 mês a partir da aprovação. Sem a data na resposta, vale o momento do processamento. Falham porque a porta não devolve a data.
  - Arquivos previstos: `apps/api/src/subscriptions/gateway/payment-gateway.ts`, `mercado-pago.gateway.ts`, `mercado-pago.gateway.spec.ts`, `apps/api/src/subscriptions/webhooks.service.ts`, `apps/api/test/webhooks-approved.e2e-spec.ts`, `apps/api/test/fake-payment-gateway.ts`

## Critérios sem tarefa

