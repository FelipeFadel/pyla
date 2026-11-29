# Plano — Issue #7

## Decisões técnicas

- **Schema (uma migration, Tarefa 1):**
  - `Subscription` ganha `status` (enum `SubscriptionStatus`: `ACTIVE`/`CANCELED`/`EXPIRED`, padrão `ACTIVE`), `currentPeriodEnd DateTime?` e `cancelAtPeriodEnd Boolean @default(false)`. Isso fecha o `// TODO #7` do `schema.prisma`. O período é opcional para não quebrar as assinaturas que os testes da US15 criam; sem período, a pessoa não é premium.
  - `SubscriptionOrder`: `id`, `userId`, `planId`, `priceCents` (o preço do plano no momento do pedido), `status` (enum `SubscriptionOrderStatus`: `PENDING`/`PAID`/`REFUSED`/`EXPIRED`), `expiresAt` (criação + 24h, pelo `Clock`) e `createdAt`.
  - `Payment`: `id`, `orderId`, `gatewayPaymentId` (único), `status` (texto do gateway: `approved`, `in_process`, `rejected`…), `statusDetail?`, `amountCents Int` e `createdAt`. Dinheiro em centavos, como no resto do schema. A §5.1 da arquitetura diz `amount decimal`; a correção entra no fechamento (Passo 4).
  - `gatewayReference` não entra: a referência enviada ao Mercado Pago é o próprio `id` do pedido, no campo `external_reference`. A §5.1 é atualizada no fechamento.
  - `WebhookEvent` não entra: é da #8.
- **Premium derivado (`architecture.md` §5.1):** a função pura `isPremium(subscription, now)` devolve verdadeiro com `status` `ACTIVE` ou `CANCELED` e `now < currentPeriodEnd`. Fica no módulo de assinatura e é a mesma que o `PremiumGuard` vai usar depois.
- **Módulo novo `subscriptions/`** (controller → service → repository), com duas rotas autenticadas:
  - `POST /subscription-orders`, corpo `{ planId }`. Respostas:
    - **201**, pedido novo;
    - **200**, o pedido pendente que já existia (CA8);
    - **409**, assinatura já ativa (CA7);
    - **404**, plano inexistente ou inativo.
  - `POST /subscription-orders/:id/payments`, corpo `{ token, paymentMethodId, issuerId?, payer: { email, identification: { type, number } } }`, que é o que o Card Payment Brick entrega. Respostas:
    - **201**, com `{ orderId, orderStatus, paymentStatus }`;
    - **409** nos casos do CA6 e do CA10;
    - **404** para pedido de outro usuário;
    - **502** se o gateway falhar.
  - O valor cobrado vem sempre de `order.priceCents`. O DTO não aceita valor, e o `forbidNonWhitelisted` recusa se o cliente mandar um.
  - A criação do pedido roda numa `$transaction` com isolamento `Serializable`, para que dois cliques simultâneos não gerem dois pedidos (RN17).
- **Gateway como porta:** a classe abstrata `PaymentGateway` tem um método `createCardPayment(...)`, implementado por `MercadoPagoGateway`.
  - A implementação usa `fetch` nativo do Node 24 em `POST https://api.mercadopago.com/v1/payments`, sem SDK.
  - Envia `Authorization: Bearer ${MP_ACCESS_TOKEN}`, `X-Idempotency-Key` igual a `<orderId>:<n>` (n = pagamentos já registrados no pedido + 1), `installments: 1` e `external_reference: orderId`.
  - Tem timeout de 10 s (`AbortSignal.timeout`). Timeout, erro de rede e 5xx viram `GatewayUnavailableError`, que o service traduz para 502.
  - No e2e, o provider `PaymentGateway` é trocado por um falso: **nenhum teste chama o Mercado Pago de verdade**.
- **Configuração (RN20, CA11):**
  - `MP_ACCESS_TOKEN` entra em `REQUIRED_VARIABLES`. Os e2e e o CI usam um valor fictício, porque o gateway é falso.
  - `MP_WEBHOOK_SECRET` não entra ainda (#8).
  - No front, `VITE_MP_PUBLIC_KEY`.
  - Os dois `.env.example` recebem os nomes, sem valores.
- **Front:**
  - Feature `features/subscription/` com a página `/assinatura`, atrás do `RequireSession`, e um link para ela na `HomePage`.
  - O formulário de cartão é o **Card Payment Brick** (`@mercadopago/sdk-react`, `initMercadoPago(VITE_MP_PUBLIC_KEY)`, `<CardPayment>`). O cartão nunca passa pelo Pyla, só o token.
  - Nos testes, o Brick é substituído por um mock que chama `onSubmit` com dados fixos.
  - O layout segue a tela 5 do Stitch, simplificada como diz a spec, com os tokens do `docs/design-tokens.md`.
- **Fora daqui:** ativação, webhook e reconciliação (#8); job de expiração, cancelar e tela "aguardando" (#37); renovação (#38).

## Tarefas

- [x] **Tarefa 1 — Criar o schema do pedido e do pagamento, com a regra de premium**
  - Cobre: base para CA2, CA3 e CA7 (passo técnico)
  - Teste primeiro: teste unitário de `isPremium`. É verdadeiro com `ACTIVE` e período no futuro, e com `CANCELED` e período no futuro. É falso com período vencido, com período nulo e com `EXPIRED`. Falha porque a função e os campos não existem.
  - Arquivos previstos: `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/<data>_add_subscription_order_and_payment/`, `apps/api/src/subscriptions/premium.ts`, `apps/api/src/subscriptions/premium.spec.ts`

- [x] **Tarefa 2 — Criar o pedido de assinatura pendente**
  - Cobre: CA2 (API)
  - Teste primeiro: e2e de `POST /subscription-orders`. Com um plano ativo, responde 201 com o pedido em `PENDING`, `priceCents` igual ao do plano e `expiresAt` igual ao relógio fixo + 24h. Mudar o preço do plano depois não altera o pedido. Plano inativo ou inexistente responde 404. Sem sessão, 401. Falha porque a rota não existe.
  - Arquivos previstos: `apps/api/src/subscriptions/` (module, controller, service, repository, `dto/`), `apps/api/src/app.module.ts`, `apps/api/test/subscription-orders-create.e2e-spec.ts`

- [x] **Tarefa 3 — Barrar o segundo pedido (RN17)**
  - Cobre: CA7, CA8 (API)
  - Teste primeiro: e2e. Com assinatura vigente (`ACTIVE` e período no futuro), responde 409 com a mensagem "assinatura já está ativa" e não grava pedido. Com um pedido pendente dentro do prazo, responde 200 com o mesmo `id` e o banco continua com um pedido só. Com o pendente vencido (relógio adiantado em 25h), responde 201 com um pedido novo. Com assinatura de período vencido, cria normalmente. Falha porque hoje todo POST cria um pedido.
  - Arquivos previstos: `apps/api/src/subscriptions/subscriptions.service.ts`, `subscriptions.repository.ts`, `apps/api/test/subscription-orders-rn17.e2e-spec.ts`

- [x] **Tarefa 4 — Criar a porta do gateway e o adaptador do Mercado Pago**
  - Cobre: CA11 (API e `.env.example`), base para CA3 e CA9 (passo técnico)
  - Teste primeiro: teste unitário do `MercadoPagoGateway`, com `fetch` falso. Confere:
    - `POST /v1/payments` vai com `Authorization: Bearer <token da config>`, `X-Idempotency-Key`, `transaction_amount` em reais calculado dos centavos recebidos, `installments: 1` e `external_reference`;
    - a resposta vira `{ gatewayPaymentId, status, statusDetail }`;
    - 5xx, erro de rede e timeout lançam `GatewayUnavailableError`;
    - o token não aparece em nenhuma mensagem de erro.

    Mais um teste de `validateEnv`: sem `MP_ACCESS_TOKEN`, a API não sobe. Falham porque nada disso existe.
  - Arquivos previstos: `apps/api/src/subscriptions/gateway/payment-gateway.ts`, `mercado-pago.gateway.ts`, `mercado-pago.gateway.spec.ts`, `apps/api/src/config/env.validation.ts`, o teste de config, `apps/api/.env.example`, o workflow de CI (valor fictício)

- [x] **Tarefa 5 — Pagar o pedido: aprovado ou em análise fica pendente**
  - Cobre: CA3, CA5 (API)
  - Teste primeiro: e2e de `POST /subscription-orders/:id/payments` com o gateway falso respondendo `approved` e depois `in_process`. Responde 201 com `orderStatus: PENDING`. Um `Payment` fica gravado com o `gatewayPaymentId` e `amountCents` igual ao `priceCents` do pedido. O gateway falso recebeu o valor do pedido. Um corpo com `amount` é recusado com 400. A `Subscription` não é criada nem alterada. Falha porque a rota não existe.
  - Arquivos previstos: `apps/api/src/subscriptions/` (controller, service, repository, `dto/pay-order.dto.ts`), `apps/api/test/subscription-orders-pay.e2e-spec.ts`

- [x] **Tarefa 6 — Recusa do gateway marca o pedido como recusado**
  - Cobre: CA4 (API)
  - Teste primeiro: e2e com o gateway falso respondendo `rejected`. Responde 201 com `orderStatus: REFUSED` e `paymentStatus: rejected`. O `Payment` fica gravado. Um novo `POST /subscription-orders` depois disso cria um pedido novo (201). Falha porque a Tarefa 5 deixa todo pedido pendente.
  - Arquivos previstos: `apps/api/src/subscriptions/subscriptions.service.ts`, `apps/api/test/subscription-orders-refused.e2e-spec.ts`

- [x] **Tarefa 7 — Recusar pagamento indevido sem chamar o gateway**
  - Cobre: CA6, CA10
  - Teste primeiro: e2e, com um contador de chamadas no gateway falso. Pagar de novo um pedido que já tem pagamento `approved` ou `in_process` responde 409. Pagar o pedido de outro usuário responde 404. Pagar um pedido `REFUSED` responde 409. Pagar um pedido pendente vencido responde 409. Em todos os casos, o gateway falso recebeu zero chamadas. Falha porque a Tarefa 5 chama o gateway sempre.
  - Arquivos previstos: `apps/api/src/subscriptions/subscriptions.service.ts`, `subscriptions.repository.ts`, `apps/api/test/subscription-orders-pay-guards.e2e-spec.ts`

- [x] **Tarefa 8 — Falha do gateway devolve 502 e preserva o pedido**
  - Cobre: CA9 (API)
  - Teste primeiro: e2e com o gateway falso lançando `GatewayUnavailableError`. Responde 502 com mensagem em português, no formato de erro da §2.1. O pedido continua `PENDING`, sem `Payment`. Uma segunda tentativa, com o gateway respondendo `approved`, funciona e reutiliza a mesma `X-Idempotency-Key` (n não avançou). Falha porque o erro ainda vira 500.
  - Arquivos previstos: `apps/api/src/subscriptions/subscriptions.service.ts`, `apps/api/test/subscription-orders-gateway-down.e2e-spec.ts`

- [x] **Tarefa 9 — Tela de assinatura: escolher o plano e abrir o formulário**
  - Cobre: CA1, CA2, CA7 e CA8 (front)
  - Teste primeiro: teste de página com API falsa. Confere:
    - `/assinatura` lista os planos de `GET /plans/available` com nome e preço "R$ X,XX / mês" e os quatro benefícios do PRD;
    - clicar em "Assinar" chama `POST /subscription-orders` e mostra o formulário de cartão (Brick mockado);
    - um 200 com pedido existente também mostra o formulário;
    - um 409 de assinatura ativa mostra o aviso "Já ativo", sem formulário;
    - nenhuma das frases proibidas pela spec aparece.

    Falha porque a página não existe.
  - Arquivos previstos: `apps/web/src/features/subscription/` (`api/`, `pages/SubscriptionPage.tsx`, `components/`), `apps/web/src/app/routes.tsx`, `apps/web/src/features/auth/pages/HomePage.tsx`, `apps/web/package.json` (`@mercadopago/sdk-react`)

- [x] **Tarefa 10 — Pagar pela tela e mostrar o resultado**
  - Cobre: CA3, CA4, CA5, CA9 e CA11 (front)
  - Teste primeiro: teste de página com o Brick mockado chamando `onSubmit`. O token e os dados do pagador vão para `POST /subscription-orders/:id/payments`, sem valor. A tela mostra:
    - com `PENDING`: "Processando pagamento";
    - com `REFUSED`: o aviso de recusa e "Tentar de novo", que cria um pedido novo;
    - com 502: a mensagem e permite tentar de novo.

    O teste confere também que o Brick é iniciado com `VITE_MP_PUBLIC_KEY` e que nenhum arquivo de `apps/web/src` menciona `MP_ACCESS_TOKEN`. Falha porque o envio não existe.
  - Arquivos previstos: `apps/web/src/features/subscription/` (componentes do pagamento e dos estados), `apps/web/.env.example`

- [x] **Tarefa 11 — Registrar no código as premissas da spec (`// TODO #<issue>`)**
  - Cobre: exigência da spec de um `// TODO #<issue>` por premissa de "Assume que" (tarefa de comentários, sem mudança de comportamento)
  - Teste primeiro: não há comportamento novo, então não há teste vermelho. O gate é a suíte inteira continuar verde (API e web) e o diff conter apenas comentários. Um `grep` confere que os três TODOs existem nos arquivos previstos.
  - Comentários:
    - `// TODO #8` em `subscriptions.service.ts`, junto do `recordPayment`: pagamento aprovado fica pendente até o webhook.
    - `// TODO #37` em `subscriptions.repository.ts` e no service: pedido vencido não vira `EXPIRED`, e não há tela de "aguardando" nem cancelar.
    - `// TODO #38` no `payOrder`: um pagamento vale um período, sem renovação.
  - Arquivos previstos: `apps/api/src/subscriptions/subscriptions.service.ts`, `apps/api/src/subscriptions/subscriptions.repository.ts`

## Critérios sem tarefa

