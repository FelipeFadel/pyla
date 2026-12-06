---
issue: 44
status: aprovada # rascunho | aprovada
---

# US02 — Registrar uma compra item a item (parte 2: telas web)

## O problema

A API já registra, lista e detalha compras (#3), mas o web não tem tela nenhuma para isso. Quem usa o Pyla não consegue guardar uma compra nem conferir o que já guardou, e sem esses dados o resto do produto não tem o que mostrar. O registro de uma compra é o cadastro mais longo do Pyla: perder a lista no meio do caminho é o principal motivo de desistência.

## A história

**Como** usuário autenticado, **eu quero** registrar uma compra inteira de uma vez — loja, data e cada item com quantidade, tamanho da embalagem e preço pago — **para que** esse registro alimente o controle do meu gasto e passe a valer como referência de preço nas próximas comparações.

> Recorte desta Issue: só as **telas web**, usando apenas o que a API já oferece. Nenhuma rota, tabela ou regra da API muda.
>
> Referência visual: `docs/prototipo/telas/registrar.html` (e `rascunho.html` para a retomada), simplificada, com os tokens do `docs/design-tokens.md`.

## Critérios de aceite

Convenção: a pessoa digita dinheiro em reais com vírgula (`8,50`) e a tela envia centavos inteiros; quantidade e tamanho aceitam até 3 casas decimais. As unidades aparecem como kg, g, L, mL e un.

**Registrar**

- [ ] **CA1 — Dado** um usuário autenticado na área interna, **quando** escolhe registrar uma compra, **então** o formulário abre com a data de hoje (dia em `America/Sao_Paulo`), loja em branco e nenhum item.
- [ ] **CA2 — Dado** os campos do item preenchidos (produto, categoria quando o produto é novo, quantidade, tamanho, unidade, preço cheio e desconto opcional), **quando** a pessoa insere o item, **então** ele entra na lista com seu subtotal (`preço cheio × quantidade`, arredondando meio centavo para cima, menos o desconto) e a soma dos itens é atualizada.
- [ ] **CA3 — Dado** um item incompleto ou inválido (sem produto; produto novo sem categoria; quantidade, tamanho ou preço ausentes, não numéricos ou menores ou iguais a zero; desconto negativo ou maior que o valor cheio; limite de tamanho da #3 excedido), **quando** a pessoa tenta inseri-lo, **então** ele não entra na lista e cada campo com problema mostra sua mensagem.
- [ ] **CA4 — Dado** um item já na lista, **quando** a pessoa o edita ou remove, **então** a lista e a soma refletem a mudança.
- [ ] **CA5 — Dado** um produto que a pessoa já registrou, **quando** ela digita parte do nome, **então** a tela sugere os produtos dela (nome e categoria) e, ao escolher um, o item usa esse produto sem pedir categoria.
- [ ] **CA6 — Dado** um nome sem sugestão escolhida, **quando** a pessoa monta o item, **então** ela escolhe uma das categorias do sistema; se a busca de sugestões falhar, ela ainda consegue seguir assim.
- [ ] **CA7 — Dado** um total pago em branco, **quando** a compra é confirmada, **então** é enviada sem ele; **dado** um total preenchido, a tela mostra a diferença de caixa (soma dos itens − total pago) antes de confirmar.
- [ ] **CA8 — Dado** um total pago maior que a soma dos itens, uma data futura ou vazia, ou nenhum item, **quando** a pessoa tenta confirmar, **então** nada é enviado e a tela diz o que corrigir.
- [ ] **CA9 — Dado** uma compra válida (com ou sem loja), **quando** a pessoa confirma, **então** a compra é gravada, os itens guardados no navegador são apagados e abre o detalhe da compra com um aviso de sucesso.
- [ ] **CA10 — Dado** um envio em andamento, **quando** a pessoa clica de novo em confirmar, **então** nenhum segundo envio acontece.
- [ ] **CA11 — Dado** uma compra que a API recusa (400 ou 404), **quando** a resposta chega, **então** o formulário continua preenchido, nada é perdido e a mensagem aparece junto do campo ou item indicado (ou no topo, quando não houver indicação).
- [ ] **CA12 — Dado** uma falha de conexão ou erro do servidor ao confirmar, **quando** o erro chega, **então** o formulário continua preenchido e a tela avisa que a compra pode ou não ter sido salva, orientando conferir a lista de compras antes de reenviar, com um link para ela.

**Abandono e retomada**

- [ ] **CA13 — Dado** um formulário com alterações não confirmadas, **quando** a aba é fechada ou recarregada, a pessoa navega para outra tela ou a sessão expira, **então** o que foi lançado (data, loja, itens e total pago) fica guardado no navegador, sem nenhum envio à API.
- [ ] **CA14 — Dado** itens guardados há até 7 dias, **quando** a pessoa volta ao formulário, **então** a tela pergunta se quer **retomar** (formulário como estava) ou **descartar** (apaga o que foi guardado e abre em branco).
- [ ] **CA15 — Dado** itens guardados sem alteração há mais de 7 dias, ou um conteúdo guardado ilegível, **quando** a pessoa abre o formulário, **então** ele é apagado e o formulário abre em branco, sem perguntar.
- [ ] **CA16 — Dado** itens guardados por um usuário, **quando** outro usuário usa o mesmo navegador, **então** não os vê nem os apaga.
- [ ] **CA17 — Dado** um navegador que não permite guardar dados, **quando** a pessoa registra uma compra, **então** o registro funciona normalmente, só sem retomada.

**Consultar**

- [ ] **CA18 — Dado** um usuário com compras, **quando** abre "Minhas compras", **então** vê as dele na ordem da API (mais recente primeiro), cada uma com data, loja (ou "Sem loja informada"), total e quantidade de itens, e pode abrir o detalhe ou registrar outra.
- [ ] **CA19 — Dado** um usuário sem compras, **quando** abre a lista, **então** vê a lista vazia com o convite para registrar a primeira.
- [ ] **CA20 — Dado** uma compra do usuário, **quando** abre o detalhe, **então** vê data, loja, cada item (produto, categoria, quantidade, tamanho, unidade, preço cheio, desconto e valor), a soma dos itens, o desconto de caixa e o total.
- [ ] **CA21 — Dado** o endereço de uma compra que não existe, não é dele ou tem id inválido, **quando** o abre, **então** vê "Compra não encontrada" com um link para a lista.
- [ ] **CA22 — Dado** uma falha ao carregar a lista, o detalhe ou as categorias, **quando** o erro chega, **então** a tela mostra a mensagem e um botão para tentar de novo.

**Acesso**

- [ ] **CA23 — Dado** uma pessoa sem sessão, **quando** acessa qualquer uma das três telas, **então** é levada ao login.

## Fora de escopo

- Qualquer mudança na API ou no banco.
- Rascunho no servidor, e portanto retomar em outro navegador ou aparelho.
- Sugestão de loja por localização e escolha de loja já cadastrada numa lista (a API não lista lojas; a pessoa digita o nome).
- Base coletiva anônima e o aviso da RN06: a compra não alimenta base nenhuma hoje, então a tela não afirma isso.
- Média de preço nas sugestões de produto e o gráfico de distribuição por categoria do protótipo.
- Corrigir ou excluir uma compra confirmada (#13).
- Categorias personalizadas (US11).
- Resumo do mês, comparação e histórico (US03, US04, US05), e os menus do protótipo que levariam a eles.
- Paginação e filtro da lista.
- Mesmo formulário aberto em duas abas ao mesmo tempo (vale a última alteração).
- Impedir duplicidade quando a pessoa decide reenviar depois de uma falha de conexão.

## Abandono no meio

A Jornada 2 do `docs/user-flows.md` tem dois nós vermelhos. **X1** (a tela morre no meio da lista): a API não tem rascunho, então o que foi lançado fica guardado só no navegador, e a pessoa decide entre retomar e descartar (CA13, CA14). **X2** (nunca mais volta): o conteúdo guardado vence 7 dias depois da última alteração (CA15); o prazo vale só para esta cópia local.

A sessão que expira leva ao login, e o conteúdo guardado é oferecido quando o mesmo usuário volta (CA13, CA16). Se a conexão cai no envio, a tela não sabe se a compra foi gravada: mantém tudo e manda conferir a lista (CA12). Se a pessoa sair da conta sem confirmar, o conteúdo fica no navegador, visível só para ela dentro do Pyla (CA16).

## Assume que

| Premissa                                                                                                                                                | Issue que fecha                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| O rascunho vive só no navegador. O `architecture.md` §5.4 prevê o servidor como fonte da verdade, e os critérios de rascunho da US02 só fecham com ele. | A abrir (US02 — rascunho no servidor)             |
| A compra confirmada não alimenta a base coletiva e a pessoa não é avisada disso.                                                                        | A abrir (US02 — base coletiva de preços)          |
| A loja é só digitada, sem sugestão por localização.                                                                                                     | A abrir (US02 — sugestão de loja por localização) |

## Depende de

- #3 (US02, API) e #2 (US01, autenticação), já na `main`.

## Dúvidas em aberto

| #   | Dúvida | Quem responde |
| --- | ------ | ------------- |
