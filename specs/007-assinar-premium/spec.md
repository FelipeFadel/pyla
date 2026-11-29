---
issue: 7
status: aprovada 
---

# US06 — Assinar o premium (parte 1: pedido e pagamento com cartão)

## O problema

O Pyla já tem o que vender: o administrador cadastra planos com nome e preço (US15). Mas ninguém consegue comprar. Não existe pedido de assinatura, nenhuma tela leva ao pagamento e o Pyla não fala com o Mercado Pago. Assinantes só existem quando são criados direto no banco. Enquanto isso não muda, o premium descrito no PRD é só promessa, e a confirmação assíncrona (US07, #8) não tem pedido nenhum para confirmar.

## A história

**Como** usuário gratuito, **eu quero** contratar a assinatura premium pagando por um meio seguro, **para que** eu libere o histórico completo, a evolução do gasto, a comparação entre lojas e a exportação.

Esta é a **parte 1** da US06. Ela cobre escolher o plano, criar o pedido e pagar com cartão dentro do Pyla (Checkout Transparente, API de Pagamentos do Mercado Pago, em sandbox). Retomar, cancelar e expirar o pedido em 24h estão na #37. A renovação automática está na #38.

**Referência visual:** tela 5 do protótipo, "Planos e Assinatura Premium" (Stitch, projeto "Pyla Grocery Tracker", registrado no `docs/design-tokens.md`). A tela é **simplificada**, com os tokens do `docs/design-tokens.md`. Ficam:

- o título "Assinatura Premium" e uma frase de apresentação;
- um cartão por plano ativo, com nome, preço "R$ X,XX / mês", a lista dos benefícios do premium descritos no PRD (histórico completo, evolução do gasto, comparação entre lojas e exportação) e o botão "Assinar";
- o formulário de cartão, que aparece no lugar do botão depois que o pedido é criado;
- os estados B "Processando", D "Recusado" e F "Já ativo" do protótipo, como aviso na própria tela.

## Critérios de aceite

- [ ] **CA1 — Dado** um usuário gratuito autenticado, **quando** ele abre a tela de assinatura, **então** vê os planos ativos (nome e preço) e pode escolher um. Plano inativo não aparece.
- [ ] **CA2 — Dado** um usuário gratuito que escolheu um plano ativo, **quando** ele confirma que quer assinar, **então** o Pyla cria no próprio banco um pedido de assinatura em "pendente", com o plano, o preço daquele momento e prazo de 24 horas a partir da criação, e mostra o formulário de cartão.
- [ ] **CA3 — Dado** um pedido pendente e um cartão de teste preenchido no formulário, **quando** o usuário paga, **então** o cartão vira token no navegador, o servidor do Pyla cria o pagamento no Mercado Pago com o valor do pedido (nunca um valor vindo do cliente) e registra esse pagamento ligado ao pedido.
- [ ] **CA4 — Dado** um pagamento recusado pelo gateway (ex.: titular `OTHE`), **quando** a resposta chega ao servidor, **então** o pedido fica "recusado", o usuário continua gratuito e a tela informa a recusa com a opção de tentar de novo. Tentar de novo cria um pedido novo.
- [ ] **CA5 — Dado** um pagamento aprovado (`APRO`) ou em análise (`CONT`) na resposta do gateway, **quando** ela chega ao servidor, **então** o pedido continua "pendente", o usuário continua gratuito e a tela mostra "processando pagamento". O Pyla não concede premium pela resposta da tela nem pela resposta síncrona: só pela confirmação assíncrona (RN16, #8).
- [ ] **CA6 — Dado** um pedido pendente que já tem um pagamento aprovado ou em análise, **quando** o usuário tenta pagar esse pedido de novo, **então** o Pyla recusa (409) sem chamar o gateway, para não cobrar duas vezes.
- [ ] **CA7 — Dado** um usuário que já tem assinatura ativa (premium vigente: status ativo ou cancelado com período ainda em curso), **quando** ele tenta assinar, **então** o Pyla não cria pedido (409) e a tela informa que a assinatura já está ativa.
- [ ] **CA8 — Dado** um usuário com um pedido pendente dentro das 24 horas, **quando** ele tenta assinar de novo (inclusive depois de fechar a aba ou abandonar o formulário), **então** o Pyla não cria um segundo pedido: devolve o mesmo pedido pendente, e a tela mostra o formulário de cartão para ele. Um pedido pendente com o prazo vencido não bloqueia: o Pyla cria um pedido novo.
- [ ] **CA9 — Dado** que o gateway está fora do ar, demora além do limite ou responde erro inesperado, **quando** o servidor tenta criar o pagamento, **então** o pedido continua "pendente" sem pagamento registrado, a resposta é 502 com mensagem em português, e a tela permite tentar de novo.
- [ ] **CA10 — Dado** um pedido de outro usuário, ou um pedido que não está pendente, **quando** alguém tenta pagá-lo, **então** o Pyla responde 404 para o pedido de outro usuário (sem revelar que ele existe) e 409 para o pedido fora de "pendente", sem chamar o gateway.
- [ ] **CA11 — Dado** qualquer tela ou resposta do fluxo, **quando** ela é exibida, **então** o Access Token do Mercado Pago não aparece no cliente, em nenhuma resposta da API nem no repositório. No front só existe a Public Key, que é pública por desenho. Os dois `.env.example` listam os nomes das variáveis, sem valores.

## Fora de escopo

- **Ativar o premium, webhook e reconciliação ativa:** são da #8 (US07). Lá também mora o período liberado por pagamento, já decidido como **1 mês de calendário** a partir da aprovação (31/01 → 28/02). Aqui nenhum pedido vira "pago" e nenhuma assinatura vira "ativa".
- **Tela "você tem um pagamento aguardando" com o prazo, cancelar o pedido e o job que expira pedidos depois de 24h:** são da #37. Aqui o prazo só é gravado e respeitado na leitura (CA8).
- **Renovação automática:** #38. Aqui um pagamento compra um período.
- **Pix, boleto e parcelamento.** Só cartão de crédito, à vista (1 parcela).
- **Checkout Pro (redirecionar para o site do Mercado Pago).** A integração é Checkout Transparente, a da Atividade 14.
- **Estorno, chargeback e cancelamento da assinatura:** dependem da #8.
- **Partes do protótipo que saem na simplificação:**
  - o seletor "Simular estado da jornada" e as abas A–F, que servem só para demonstrar o protótipo;
  - o breadcrumb e o selo "Ambiente integrado";
  - o gráfico "Economia projetada anual" e a tabela "Gratuito vs. Premium";
  - o rodapé com "ID do contrato".
- **Estados do protótipo que não são desta parte:**
  - C, "Aguardando Pix/Boleto": só cartão;
  - E, "Ativo": é a #8;
  - a tela de pedido aguardando com prazo: é a #37.
- **Frases do protótipo que a tela não pode prometer,** porque não são verdade nesta entrega: "Cobrança mensal recorrente" (#38), "Cancele quando quiser", "Sem fidelidade, interrompa pelo painel" (não há cancelamento), "Alertas de menor preço" e "Suporte prioritário" (não existem no PRD).

## Abandono no meio

A Jornada 1 do `docs/user-flows.md` foi desenhada para um checkout **fora** do site (sair, pagar no Mercado Pago e voltar para `/assinatura/retorno`). Com o Checkout Transparente a pessoa não sai do Pyla: o formulário de cartão está na própria tela. Por isso os nós vermelhos mudam de forma.

- **X1, fecha a aba no checkout:** vira "fecha a aba com o formulário de cartão aberto". O pedido já existe e fica "pendente", e a pessoa continua gratuita. Ao voltar e pedir para assinar de novo dentro das 24h, recebe o mesmo pedido e o mesmo formulário, sem pedido duplicado (CA8). A tela de "pagamento aguardando", com prazo e botão de cancelar, é da #37.
- **M, fecha o app depois de pagar:** o pagamento já foi criado pelo servidor e o pedido segue "pendente" (CA5). Ao voltar, tentar pagar de novo é recusado (CA6) e nada é cobrado duas vezes. A ativação chega pela #8, com o app aberto ou não.
- **L, o webhook nunca chega:** resolvido na `architecture.md` §5.4 (reconciliação ativa). É da #8.
- **A rede cai ou o gateway falha no meio do pagamento:** o pedido fica "pendente" sem pagamento (CA9). O servidor manda uma chave de idempotência ao Mercado Pago, derivada do pedido e da tentativa, para que um reenvio da mesma tentativa não gere duas cobranças.
- **A sessão expira com o formulário aberto:** o pagamento é recusado com 401, como em qualquer rota protegida, e nada é cobrado, porque o gateway só é chamado depois do guard.

## Assume que

| Premissa                                                                                                                                                      | Issue que fecha |
|---------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------|
| Ninguém vira premium por esta história: pedidos com pagamento aprovado ficam "pendentes" até a confirmação assíncrona.                                        | #8 (US07)       |
| Pedido pendente vencido não é marcado como "expirado" no banco. Ele só deixa de bloquear um pedido novo (CA8). Não há tela de "aguardando" nem como cancelar. | #37             |
| Um pagamento aprovado vale um período. Não existe renovação automática.                                                                                       | #38             |
| A Jornada 1 do `docs/user-flows.md` ainda descreve o checkout fora do site. A atualização do diagrama entra no fechamento desta Issue.                        | #7 (Passo 4)    |

## Depende de

- #30 (US15, na `main`): planos ativos e `GET /plans/available`.

## Dúvidas em aberto

| # | Dúvida | Quem responde |
|---|--------|---------------|
