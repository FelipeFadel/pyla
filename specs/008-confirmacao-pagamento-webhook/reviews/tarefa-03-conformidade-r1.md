# Parecer de Conformidade — Tarefa 3

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA2: assinatura ausente, 401, sem consultar o gateway, nada muda, evento "assinatura inválida" | atendido | `webhooks.service.ts` (verifica antes de qualquer leitura, grava `SIGNATURE_INVALID` com `signatureValid:false`, lança 401). E2E "sem x-signature" confere `getPaymentCalls` vazio, contagens de pedido, assinatura e pagamento iguais a 0, e o evento gravado. |
| CA2: calculada com outro segredo | atendido | E2E "com segredo errado" e unitário "outro segredo". |
| CA2: `ts` fora de 5 min | atendido | `webhook-signature.ts` (`SIGNATURE_TOLERANCE_MS`). Unitário testa os limites (5 min exatos aceita, +1 ms recusa) e o e2e "ts vencido" dá 401. |
| CA2: malformada | atendido | `parseHeader` e `verifyWebhookSignature` nunca lançam. Unitário cobre cabeçalho ausente, "lixo", sem `v1`, `ts` não numérico e `v1` de tamanho errado (com `not.toThrow`). Não há e2e só para "malformada", mas o plano não o exigia e o unitário prova o critério. |
| Tarefa 3: manifesto correto e `data.id` em minúsculas | atendido | `buildManifest` e `webhook-signature.spec.ts`. |
| Tarefa 3: type diferente de `payment` com assinatura válida, 200 e `IGNORED` | atendido | E2E "type diferente de payment". Também confere payload, tipo e `gatewayPaymentId`. |
| Tarefa 3: rota sem sessão, outras seguem fechadas | atendido | `@Public()` em `webhooks.controller.ts`. E2E chama sem sessão e confere 401 em `POST /subscription-orders`. |
| CA11 (API): segredo fora de resposta, log e payload gravado | atendido | E2E confere que o segredo não aparece no corpo do 401 nem no payload. O diff não loga o segredo. A falha de boot sem `MP_WEBHOOK_SECRET` e o `.env.example` vieram na Tarefa 2 (fora desta). |
| Escopo: `type=payment` com assinatura válida só registra `IGNORED` e responde 200 | atendido | `webhooks.service.ts` registra `IGNORED` para qualquer tipo, como combinado. O comentário diz isso. O efeito fica para a Tarefa 4. O `// TODO` da reconciliação ficou de fora, como combinado. |
| CA1, CA3 a CA10, CA12 a CA15 | fora desta tarefa | Tarefas 4 a 10. |

## Testes rodados
- `npm test -w apps/api`: 12 arquivos e 86 testes passaram. O log de erro "banco fora" é saída esperada do `subscriptions.service.spec.ts`.
- E2E novo (`test/webhooks-signature.e2e-spec.ts`): 5 de 5 passaram.

## Apontamentos
Nenhum.

Observação não bloqueante: o helper `nadaMudou` do e2e afirma que as tabelas de pedido, assinatura e pagamento têm contagem 0 no banco inteiro. Isso depende de o banco estar limpo, e o banco é compartilhado. Hoje passou, mas pode falhar se outra suíte deixar dados. Isso é robustez de teste, não conformidade com a spec.
