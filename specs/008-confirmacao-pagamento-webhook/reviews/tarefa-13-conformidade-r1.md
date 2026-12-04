# Parecer de Conformidade — Tarefa 13

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA3: nenhum registro duplicado quando o webhook grava o `Payment` antes da resposta da cobrança (um só `Payment`) | atendido | apps/api/src/subscriptions/subscriptions.repository.ts:283 (via `savePayment`, 214-238); apps/api/test/subscription-orders-webhook-first.e2e-spec.ts:129-135 |
| CA3: as duas respostas são 2xx (webhook 200, cobrança 201, sem erro para quem já foi cobrado) | atendido | apps/api/test/subscription-orders-webhook-first.e2e-spec.ts:122-123 |
| Tarefa: a requisição devolve o `orderStatus` atual (`PAID`, `REFUSED`, `PENDING`) | atendido | repository.ts:295-298; e2e:124-128, 136-139 |
| Tarefa / CA3, CA6: o status do `Payment` e o do pedido não regridem (webhook `approved`, cobrança `in_process`) | atendido | repository.ts:232-237 e 289-294; e2e:93 |
| Tarefa: a trava de pagamento é liberada | atendido | repository.ts:285-288; e2e:140 |
| Tarefa: e2e de `POST /subscription-orders/:id/payments` com o gateway falso entregando o webhook assinado antes de devolver o resultado | atendido | e2e:78-88, 101-120 |
| CA3: assinatura sem segundo período; demais pontos do CA3 (reentrega do mesmo webhook) e os outros critérios de aceite | fora desta tarefa | — |

## Apontamentos

(nenhum)

---

**Execução (em `c:\Users\Usuário\pyla\apps\api`)**
- `npm run test`: 12 arquivos, 90 testes, todos passaram.
- `npm run lint` e `npm run build`: exit 0.
- `npm run test:e2e`: 37 arquivos, 386 testes, todos passaram. O arquivo novo entra no padrão `**/*.e2e-spec.ts`.
- O e2e rodou no banco temporário `pyla_e2e_t13_conf`, criado, migrado com `prisma migrate deploy` e removido ao final. O banco `pyla` e o `.env` não foram alterados.
- O `git status` ao final é o mesmo do início.
- Não observei a fase RED em execução, porque isso exigiria alterar o código. Pela leitura do diff, o `tx.payment.create` anterior violaria a unicidade de `gatewayPaymentId` nos quatro casos do teste, já que em todos o webhook grava o `Payment` antes.
- Existe no container um banco `pyla_e2e_t13_cod`, que não foi criado por mim (provavelmente do outro revisor). Não mexi nele; vale conferir se foi removido depois.
