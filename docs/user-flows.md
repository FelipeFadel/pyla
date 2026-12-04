# 🗺️ Jornadas de Usuário

**Projeto:** Pyla — controle de gastos de mercado com comparação colaborativa de preços
**Versão:** 1.0.0 · gerado via `/utf-flows`
**Última atualização:** 2026-09-07 · Jornada 2 adicionada

> 🤖 **Este documento é a fonte da verdade sobre O QUE A PESSOA VIVE na tela** —
> o caminho do primeiro clique até o objetivo, e principalmente os pontos onde ela
> trava, espera ou desiste.
>
> ✍️ **Não preencha na mão:** rode `/utf-flows`. A entrevista escolhe a história que
> merece o desenho, obriga o ponto de desistência a aparecer e cobra a decisão sobre
> ele.
>
> 🚫 **Não duplique:** regra de negócio mora no `prd.md`; estado, entidade e contrato
> moram no `architecture.md`. Aqui mora o caminho.

---

## Jornada 1 — Assinar o premium e ter o pagamento confirmado

**Story:** US06 (assinar o premium) + US07 (confirmação assíncrona via webhook)
**Critérios que ela marca:** depende do tempo · depende de outra pessoa (o gateway) · pode ser abandonada. Com o Checkout Transparente a pessoa **não sai do Pyla**: o formulário de cartão fica dentro da tela de assinatura.

```mermaid
flowchart TD
    A(["Usuário gratuito abre a tela de assinatura"]) --> B{"Já tem assinatura ativa?"}
    B -->|"sim"| B1["Pyla informa: 'assinatura já ativa'<br/>não cria pedido"]
    B -->|"não"| C["«pessoa» escolhe o plano"]
    C --> D["Pyla cria o Pedido de assinatura PENDENTE<br/>ou devolve o pendente que já existe, sem segundo pedido"]
    D --> E["Formulário de cartão dentro do Pyla"]
    E --> F{"O que a pessoa faz?"}
    F -->|"fecha a aba com o formulário aberto"| X1[["Some no formulário — o Pedido<br/>fica PENDENTE. Por quanto tempo?"]]
    F -->|"paga"| G{"O que o gateway decide?"}
    G -->|"recusado"| H["Pedido RECUSADO<br/>«pessoa» continua gratuita, pode tentar de novo (pedido novo)"]
    G -->|"aprovado ou em análise"| I["Pedido continua PENDENTE<br/>tela mostra 'Estamos confirmando seu pagamento'"]
    G -->|"gateway fora do ar (502)"| J["Pedido segue PENDENTE, sem pagamento gravado<br/>«pessoa» tenta de novo"]
    I --> M[["«pessoa» fecha o app aqui,<br/>depois de pagar. O que ela vê ao voltar?"]]
    I --> K{"O webhook ou a reconciliação confirmou<br/>o pagamento? (US07)"}
    K -->|"sim, pagamento aprovado"| N(["Pedido PAGO · assinatura ATIVA<br/>«pessoa» é premium — mesmo com o app fechado"])
    K -->|"ainda não"| O["«pessoa» segue vendo 'confirmando'<br/>continua gratuita"]
    O --> L[["E se a confirmação NUNCA chegar?<br/>a pessoa fica 'confirmando' para sempre?"]]

    style X1 fill:#ffe0e0,stroke:#c62828
    style M fill:#ffe0e0,stroke:#c62828
    style L fill:#ffe0e0,stroke:#c62828
```

**O que decidimos sobre o nó vermelho X1 — a pessoa fecha a aba com o formulário de cartão aberto:**

O Pedido de assinatura fica PENDENTE e ela continua como usuária gratuita — nenhum acesso premium é liberado. O pedido tem validade de 24 horas. Se ela volta ao Pyla e pede a assinatura de novo dentro desse prazo, recebe o mesmo pedido, e o Pyla não cria um segundo. A tela de "pagamento aguardando" com o prazo, o cancelamento do pedido e a expiração automática após 24h são da #37.

**O que decidimos sobre o nó vermelho M — a pessoa fecha o app depois de pagar:**

O pedido segue PENDENTE até a confirmação do gateway. Se ela voltar e tentar pagar de novo, o Pyla recusa com 409, para não cobrar duas vezes. A ativação do premium depende só da confirmação do gateway (RN16, US07) e não exige que o app esteja aberto; ela veio com a #8, pelo webhook.

**O nó vermelho L — a confirmação nunca chega:** já foi resolvido na `architecture.md` §5.4: o Pyla faz reconciliação ativa dos pedidos pendentes, e não depende só do webhook. A implementação é da #40 e ainda não foi feita: até lá, se o webhook não chegar, o pedido fica PENDENTE.

---

## Jornada 2 — Registrar uma compra item a item

**Story:** US02 (registrar uma compra item a item)
**Critérios que ela marca:** pode ser abandonada no meio — é o cadastro mais longo do produto (`L`), e o rascunho de compra é o ponto de desistência. Não marca "sai do site e volta", "depende do tempo" nem "depende de outra pessoa"; a jornada existe pelo volume de uso e pelo abandono no meio da lista.

```mermaid
flowchart TD
    A(["«pessoa» quer registrar a compra que acabou de fazer"]) --> A2["Tela abre com data = hoje já preenchida<br/>«pessoa» pode trocar qualquer campo"]
    A2 --> B{"Concedeu acesso à localização e<br/>há loja conhecida por perto?"}
    B -->|"sim"| C["Campo loja já abre preenchido<br/>com a loja mais próxima — «pessoa» apaga ou troca"]
    B -->|"não (negou ou sem loja perto)"| D["Campo loja fica em branco<br/>(loja é opcional, não bloqueia)"]
    C --> E
    D --> E["«pessoa» adiciona o 1º item<br/>produto, quantidade, tamanho+unidade, preço cheio"]
    E --> F{"«pessoa» digitou um produto que já registrou antes?"}
    F -->|"sim"| G["Pyla oferece o produto existente<br/>para reaproveitar (não duplica)"]
    F -->|"não"| H["Produto novo será criado ao confirmar<br/>com uma categoria"]
    G --> I
    H --> I["«pessoa» segue adicionando itens<br/>(desconto por item é opcional)"]
    I --> J{"«pessoa» sai da tela antes de confirmar?"}
    J -->|"sim, de propósito ou não"| X1[["Some no meio da lista.<br/>O que acontece com os itens já digitados?"]]
    J -->|"não, vai confirmar"| K["«pessoa» informa o total efetivamente pago"]
    K --> L{"Validação da compra inteira"}
    L -->|"algum item inválido<br/>(preço ≤ 0, qtd ≤ 0, tamanho ausente)"| M["Compra recusada, aponta item e campo<br/>NADA é persistido — «pessoa» corrige"]
    L -->|"data no futuro"| N["Recusada com mensagem clara"]
    L -->|"total pago > soma dos itens com desconto"| O["Recusada (RN23) — «pessoa» ajusta"]
    L -->|"tudo válido"| P(["Compra confirmada<br/>itens entram no resumo, no histórico<br/>e na base coletiva anônima"])
    M --> K
    X1 --> Q{"«pessoa» volta ao Pyla depois"}
    Q -->|"retoma o rascunho"| I
    Q -->|"descarta o rascunho"| R(["Nada é persistido de forma definitiva"])
    Q -->|"nunca mais volta"| X2[["O rascunho fica guardado para sempre?"]]

    style X1 fill:#ffe0e0,stroke:#c62828
    style X2 fill:#ffe0e0,stroke:#c62828
```

**Ponto de fluxo — a tela já abre com valores prováveis, para encurtar o cadastro:**

O registro de uma compra é o cadastro mais longo do Pyla, então a tela abre com o que quase sempre é verdade: a data já vem com o dia de hoje, e o campo loja já vem preenchido com a loja conhecida mais próxima quando a localização foi concedida e há uma por perto. Nada disso é imposto — a pessoa troca a data (se a compra foi outro dia) ou apaga/substitui a loja livremente antes de confirmar. As regras do PRD continuam valendo por cima do valor pré-preenchido: data futura é recusada na confirmação (RN05) e a loja segue opcional (RN09), então deixar o campo em branco não bloqueia o registro.

**O que decidimos sobre o nó vermelho X1 — a tela morre no meio da lista, sem a pessoa salvar de propósito:**

Enquanto a pessoa monta a compra, os itens já digitados ficam guardados no servidor e também no navegador dela (o servidor é a fonte da verdade; o navegador é cópia para quando a conexão cai — decisão do `architecture.md` §5.4). Se a aba fecha de repente — queda de conexão, bateria, fechar sem querer — ela reabre o Pyla e reencontra a compra em andamento, com os itens até o último que digitou, para retomar ou descartar. Nada disso conta para o resumo do mês, o histórico de preço ou a base coletiva: só a confirmação torna a compra efetiva.

**O que decidimos sobre o nó vermelho X2 — a pessoa cria o rascunho e nunca mais volta:**

Só existe um rascunho de compra por vez: começar uma compra nova quando já há um rascunho aberto leva a pessoa a decidir entre retomar o existente ou descartá-lo. Isso impede que rascunhos se acumulem. Além disso, um rascunho sem atividade por um prazo (a definir na spec da US02) expira sozinho e é descartado — como o rascunho nunca entrou em resumo, histórico ou base coletiva, nada de real se perde nesse descarte. Na prática, a pessoa nunca volta a uma lista cheia de compras pela metade: no máximo há uma, e ela some se ficar esquecida tempo demais.

---

## Dúvidas em aberto

| # | Dúvida | Onde ela precisa ser resolvida |
| --- | --- | --- |
| 1 | Se o webhook de confirmação de pagamento nunca chega (perdido, gateway fora do ar), a pessoa que pagou de verdade fica presa em "processando". O Pyla consulta o gateway ativamente (polling / rotina de reconciliação dos pedidos PENDENTES) ou depende exclusivamente do webhook? Se depende só do webhook, o pedido expira em 24h e a pessoa é orientada a tentar de novo — assumindo o risco de pagamento feito sem assinatura ativada. | ✅ **Resolvida** — `architecture.md` §5.4: o Pyla faz reconciliação ativa dos pedidos `PENDING`; RN16 emendada no PRD. |
| 2 | Prazo exato e regras finas do "pagamento aguardando" (retomar o mesmo checkout do Mercado Pago é sempre possível dentro das 24h? o link do gateway expira antes disso?). | spec da US06. |
| 3 | Onde o Rascunho de compra é persistido: só no navegador da pessoa (não retomável em outro dispositivo), no servidor (retomável de qualquer lugar), ou os dois. O critério da US02 fala em "encontra a compra como rascunho para retomar ou descartar" sem dizer onde — decidimos seguir o comportamento do PRD e deixar a persistência para a arquitetura. | ✅ **Resolvida** — `architecture.md` §5.4: o rascunho fica no servidor e no navegador; o servidor é a fonte da verdade. |
| 4 | Prazo de inatividade após o qual o rascunho único expira sozinho. | spec da US02. |
