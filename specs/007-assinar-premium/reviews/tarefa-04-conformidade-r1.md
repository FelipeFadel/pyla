# Parecer de Conformidade — Tarefa 4

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec/plano) | Situação | Onde |
| --- | --- | --- |
| CA11: `MP_ACCESS_TOKEN` vira variável obrigatória e a API não sobe sem ela (vazio vale como ausente) | atendido | `apps/api/src/config/env.validation.ts` (REQUIRED_VARIABLES); `env.validation.spec.ts` (ausente e `'  '`) |
| CA11: `.env.example` da API lista o nome sem valor | atendido | `apps/api/.env.example` (`MP_ACCESS_TOKEN=`) |
| CA11/RN20: nenhum segredo real no repositório | atendido | `ci.yml` usa `TEST-token-so-para-o-ci` (fictício). O `.env.example` está vazio. Os testes usam `TEST-segredo-do-mercado-pago`, que é fictício. O `.env` local não está no diff (8 arquivos, nenhum `.env`). O grep por `APP_USR` e `TEST-<hex>` no diff não achou nada. |
| CA11: o token não aparece em erro nem em resposta | atendido | `mercado-pago.gateway.ts`: o `catch` descarta o erro original. A mensagem de erro traz só o status HTTP. Dois testes conferem `message` e o objeto serializado (`getOwnPropertyNames`), um com erro de rede que contém o token e outro com resposta 500 que ecoa o token. |
| Base CA3: `POST /v1/payments` com `Authorization: Bearer` (token vindo da config), `X-Idempotency-Key`, `transaction_amount = centavos/100`, `installments: 1`, `external_reference = orderId`, e resposta mapeada para `{ gatewayPaymentId, status, statusDetail }` | atendido | `mercado-pago.gateway.ts`; spec, testes 1 e 3. O corpo é conferido por `toEqual`, e `gatewayPaymentId` vira string. |
| Base CA9: 5xx, erro de rede e timeout lançam `GatewayUnavailableError`, com timeout de 10 s | atendido | `AbortSignal.timeout(10_000)`; testes de 5xx, rede e timeout. Um 4xx inesperado e um corpo que não é JSON também viram `GatewayUnavailableError`, o que cobre o "erro inesperado" do CA9. |
| Cartão recusado volta 2xx com `rejected` e não é tratado como indisponibilidade (base do CA4) | atendido | O teste "converte a resposta" usa `rejected`. |
| Execução | atendido | `npm test -w apps/api`: 8 arquivos e 37 testes passam. `npm run lint -w apps/api` não apontou nada. O e2e não foi rodado, como pedido. |

## Apontamentos
Nenhum.

Observações não bloqueantes:
- `subscriptions.module.ts` registra `{ provide: PaymentGateway, useClass: MercadoPagoGateway }`. O plano não lista esse arquivo para a Tarefa 4. É só o provider, nenhuma rota nem service o usa, e é a base necessária para a Tarefa 5. Não vejo escopo inflado.
- `PaymentGateway`, `CardPaymentInput` e `MercadoPagoGateway` carregam `paymentMethodId`, `issuerId`, `payer` e `description` além do que o texto da tarefa lista. O Mercado Pago exige esses campos em `/v1/payments`. Como nenhum service os usa ainda, a Tarefa 5 deve confirmar que os fornece.
