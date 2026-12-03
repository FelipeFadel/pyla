---
issue: 8
status: aprovada
---

# US07 — Confirmação assíncrona do pagamento via webhook

## O problema

Hoje a pessoa paga e nada acontece depois. A #7 cria o pedido e cobra o cartão, mas deixa o pedido "pendente" para sempre: ninguém vira premium, porque a ativação só pode vir do gateway (RN16). O Pyla ainda não tem uma rota que o Mercado Pago possa chamar, não verifica a assinatura de uma notificação e não sabe o que fazer quando o mesmo aviso chega duas vezes. Sem isso, quem pagou continua gratuito, e uma rota aberta mal feita deixaria qualquer pessoa marcar o próprio pedido como pago.

## A história

**Como** dono do produto, **eu quero** que o Pyla receba do gateway a confirmação do pagamento por webhook, com a assinatura da notificação verificada, **para que** o estado da assinatura do usuário fique sempre consistente com o que de fato foi pago, mesmo que o usuário feche o app.

O texto é o da US07 do `docs/prd.md`. Esta Issue entrega o webhook e o que a pessoa vê depois de pagar: a tela passa a mostrar "pago" quando a confirmação chega. A **reconciliação ativa** (critério 6 da US07 no PRD) fica fora desta Issue, como decidido.

## Critérios de aceite

- [ ] **CA1 — Dado** um webhook com assinatura válida notificando um pagamento que, consultado no gateway, está aprovado (`approved`), **quando** o Pyla o processa, **então** o pedido correspondente passa a "pago" e a assinatura do usuário fica "ativa", com o plano e o preço do pedido e o período de **1 mês de calendário** a partir da aprovação (31/01 → 28/02). Vale mesmo que o usuário não esteja com o app aberto, que o pagamento estivesse "em análise" antes e que o pedido já tenha passado das 24 horas. A assinatura que já existia para a pessoa (vencida, cancelada ou expirada) é reaproveitada, sem criar uma segunda.
- [ ] **CA2 — Dado** um webhook com assinatura ausente, malformada, calculada com outro segredo ou com `ts` fora da tolerância de 5 minutos, **quando** ele chega, **então** o Pyla responde 401, não consulta o gateway, não altera nenhum pedido, pagamento ou assinatura, e registra o evento como "assinatura inválida".
- [ ] **CA3 — Dado** o mesmo webhook entregue duas vezes, em sequência ou ao mesmo tempo, **quando** a segunda notificação é processada, **então** o estado não muda de novo: o pedido já "pago" continua igual, a assinatura não ganha um segundo período e nenhum registro é duplicado. As duas respostas são 2xx.
- [ ] **CA4 — Dado** um webhook cujo pagamento, consultado no gateway, está recusado ou cancelado (`rejected`, `cancelled`) e o pedido ainda "pendente", **quando** processado, **então** o pedido passa a "recusado", a pessoa continua gratuita e a tela, se aberta, mostra a recusa com a opção de tentar de novo.
- [ ] **CA5 — Dado** um webhook cujo pagamento está em análise (`in_process`, `pending`), **quando** processado, **então** o pedido continua "pendente", ninguém vira premium e o evento é registrado. Quando o gateway decidir, o aviso seguinte resolve o pedido (CA1 ou CA4).
- [ ] **CA6 — Dado** uma notificação atrasada ou fora de ordem (por exemplo, um aviso "em análise" que chega depois de o pedido já estar "pago"), **quando** processada, **então** o pedido não regride: estados finais ("pago", "recusado", "expirado") não voltam para "pendente" e uma aprovação não reabre um pedido já "recusado". O evento é registrado como ignorado.
- [ ] **CA7 — Dado** um webhook de falha, estorno ou contestação (`refunded`, `charged_back`) de um pagamento já aprovado, **quando** processado, **então** a assinatura é marcada para não renovar (status "cancelada"), mas o acesso premium continua até o fim do período já pago (RN19). O pedido continua "pago".
- [ ] **CA8 — Dado** um webhook cujo pagamento o gateway não conhece, ou cujo `external_reference` não aponta para nenhum pedido do Pyla, **quando** ele chega, **então** é registrado e ignorado com segurança: o Pyla responde 2xx e nenhum estado muda.
- [ ] **CA9 — Dado** um webhook com assinatura válida, **quando** o gateway está fora do ar ou demora além do limite na consulta do pagamento, **então** o Pyla responde 5xx para o gateway reenviar o aviso depois, não altera nada e registra o evento.
- [ ] **CA10 — Dado** um pagamento aprovado cujo valor não bate com o preço do pedido, **quando** o webhook é processado, **então** o pedido continua "pendente", ninguém vira premium e o evento é registrado como divergente. O valor que vale é o do pedido, e a resposta do gateway nunca o define.
- [ ] **CA11 — Dado** qualquer resposta, log ou tela do fluxo, **quando** exibidos, **então** o segredo do webhook não aparece neles, nem no repositório. A API não sobe sem `MP_WEBHOOK_SECRET`, e os `.env.example` listam o nome da variável, sem valor.
- [ ] **CA12 — Dado** o dono de um pedido, **quando** ele consulta o próprio pedido, **então** recebe o estado atual (`PENDING`, `PAID`, `REFUSED`, `EXPIRED`). O pedido de outro usuário responde 404, e sem sessão, 401.
- [ ] **CA13 — Dado** que a pessoa acabou de pagar e o pedido está "pendente", **quando** a tela de assinatura está aberta, **então** ela mostra "Estamos confirmando seu pagamento", consulta o pedido sozinha a cada poucos segundos e, quando ele fica "pago", mostra "Premium ativo", sem recarregar a página. Se ele ficar "recusado", mostra a recusa com "Tentar de novo".
- [ ] **CA14 — Dado** um usuário autenticado, **quando** a tela de assinatura carrega o formulário de cartão, **então** a Public Key vem de uma rota da API, e não de variável do front. A rota exige sessão e devolve só a Public Key. O Access Token e o segredo do webhook nunca saem do servidor.
- [ ] **CA15 — Dado** um pagamento enviado pela tela, **quando** o servidor cria a cobrança, **então** o e-mail do pagador é o da conta logada. O corpo da requisição não aceita e-mail do pagador (400 se vier), e o formulário de cartão recebe o e-mail da conta, sem pedir outro.

## Fora de escopo

- **Reconciliação ativa** (job que consulta o gateway sobre pedidos pendentes quando o webhook não chega): é o critério 6 da US07 no PRD e vai para outra Issue. Por isso a US07 **não** fecha como `Live` com esta Issue.
- **Expiração do pedido em 24h**, tela "pagamento aguardando" e cancelar o pedido: #37.
- **Renovação automática** e nova cobrança no fim do período: #38.
- **Estorno feito pelo Pyla, pelo administrador ou pela tela.** Aqui o Pyla só **reage** ao aviso de estorno do gateway.
- **Pix, boleto e parcelamento.** Só cartão à vista.
- **Administração de assinaturas** pelo administrador.
- **Fila de eventos.** A notificação é processada na própria requisição e o Pyla responde rápido; não há processamento posterior em segundo plano.
- **Painel de eventos de webhook** ou tela para ver o registro. O evento é só gravado no banco.

## Abandono no meio

Os nós vermelhos da Jornada 1 do `docs/user-flows.md` que dependem desta Issue:

- **M, fecha o app depois de pagar:** o webhook chega com o app fechado, o pedido passa a "pago" e a assinatura a "ativa" (CA1). Ao voltar, a tela já mostra o Premium ativo e a pessoa não consegue assinar de novo (409 da #7).
- **L, o webhook nunca chega** (túnel caído, rede, entrega falha): com a reconciliação fora desta Issue, o pedido fica "pendente" e a pessoa continua gratuita, mesmo tendo pago. É a premissa mais séria desta entrega, registrada abaixo. O que esta Issue garante é o lado do Pyla: se a entrega falha porque o gateway da consulta está fora do ar, o Pyla responde 5xx e o Mercado Pago reenvia (CA9).
- **O mesmo aviso duas vezes, ou chega atrasado:** a resposta da cobrança e o webhook falam do mesmo pagamento, e o gateway reenvia quando não recebe 2xx rápido. Tratados em CA3 e CA6.
- **A rede cai no meio do processamento:** o pagamento e o pedido mudam juntos ou não mudam (uma transação), então o reenvio do aviso encontra o estado anterior e refaz o efeito uma vez só.
- **Aviso falso:** quem chama a rota sem a assinatura do gateway recebe 401 e não muda nada (CA2). Mesmo com assinatura válida, o status e o valor vêm da consulta ao gateway, e não do corpo do aviso (CA1, CA10).
- **A sessão expira com a tela de confirmação aberta:** a consulta do pedido responde 401 e a tela leva ao login. O pedido continua se confirmando sozinho no servidor.

## Assume que

| Premissa                                                                                                                                                                     | Issue que fecha                     |
|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------|
| Se o webhook não chegar, nada recupera o pagamento: o pedido fica "pendente" e a pessoa continua gratuita mesmo tendo pago. A consulta ativa do gateway não existe.          | Reconciliação ativa (#40)           |
| Pedido que expirou depois das 24h não vira "expirado" no banco, e um pagamento aprovado depois do prazo ativa a assinatura mesmo assim.                                      | #37                                 |
| Um pagamento aprovado vale um período (1 mês). Não há renovação nem nova cobrança.                                                                                           | #38                                 |
| Pagamento aprovado que chega para um pedido já "recusado" ou "expirado" não ativa nada e fica só registrado. O dinheiro cobrado nesse caso só volta por estorno feito à mão. | #41                                 |

## Depende de

- #7 (US06 parte 1, na `main`): pedido, pagamento, a porta `PaymentGateway` e o schema de assinatura.

## Dúvidas em aberto

| # | Dúvida                                                                                                                                           | Quem responde |
|---|--------------------------------------------------------------------------------------------------------------------------------------------------|---------------|
| 1 | ~~Qual é o número da Issue da reconciliação ativa, para o `// TODO #<issue>` da premissa 1?~~ **Respondida:** #40, aberta depois da aprovação da spec. | Você          |
