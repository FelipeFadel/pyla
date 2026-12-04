# Parecer de Conformidade — Tarefa 11

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA2: `ts` fora da tolerância de 5 minutos é recusado, inclusive quando vem em segundos | atendido | apps/api/src/subscriptions/webhook-signature.ts:43-56; webhook-signature.spec.ts:91-95 |
| CA2: ausente, malformada ou com outro segredo continua recusada com 401, sem consultar o gateway, sem alterar estado e com o evento "assinatura inválida" | atendido (sem regressão) | webhook-signature.spec.ts:60-66 e 97-114; apps/api/test/webhooks-signature.e2e-spec.ts:80-118 |
| Tarefa: `ts` em segundos dentro da tolerância é aceito, inclusive no limite de 5 minutos | atendido | webhook-signature.spec.ts:86-89 |
| Tarefa: `ts` em milissegundos continua valendo | atendido | webhook-signature.spec.ts:50-78; webhooks-signature.e2e-spec.ts:120-136 |
| Tarefa: a conversão vale só para a tolerância, e o manifesto do HMAC usa o `ts` como veio | atendido (o teste assina com o valor em segundos e falharia se o manifesto fosse convertido) | webhook-signature.ts:54 e 59; webhook-signature.spec.ts:82-88 |
| Tarefa: e2e de `POST /webhooks/mercadopago` com `ts` em segundos responde 200 | atendido | webhooks-signature.e2e-spec.ts:138-147 |
| CA1: destravar a notificação real do gateway (parte desta tarefa: a assinatura em segundos deixa de receber 401) | atendido no que cabe à tarefa; não testado contra o gateway real nesta revisão. A ativação da assinatura está fora desta tarefa | webhook-signature.ts:43-56 |

## Apontamentos

---

Notas da execução (fora do parecer):
- Diff revisado: `git diff ca53639`. Ele toca só os três arquivos previstos na tarefa, sem escopo além do pedido.
- Unitários (`npm run test` em apps/api): 12 arquivos, 90 testes, todos passaram. A linha de ERROR no log vem de um cenário de falha simulado em `subscriptions.service.spec.ts`.
- E2E `test/webhooks-signature`: 6 de 6 passaram, no banco temporário `pyla_e2e_rev_conf`, com as migrations aplicadas por `migrate deploy`. O banco foi removido ao final. O `.env`, o banco `pyla` e o servidor da porta 3000 não foram alterados.
- A fase RED não foi reproduzida em execução, porque não alterei arquivos. Pela leitura do diff, o código anterior comparava um `ts` em segundos com o relógio em milissegundos e sempre o recusava.
- Ao final, o container `pyla-db` ainda tinha um banco `pyla_e2e_rev_cod`. Não fui eu que o criei (suponho que seja do outro revisor) e não mexi nele. Vale conferir se foi removido.
