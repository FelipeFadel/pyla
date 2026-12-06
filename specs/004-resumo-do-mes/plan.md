# Plano — Issue #4

## Decisões técnicas

- **API e tela, sem tabela nova.** O resumo é leitura sobre `Purchase`,
  `PurchaseItem`, `Product`, `Category` e `Store`, sem migration. Nada é gravado.
- **Módulo novo `summary` na API** (`controller → service → repository`), com
  `GET /summary?month=AAAA-MM`. Sem `month`, vale o mês corrente. A resposta sai
  em `{ data }` com dinheiro em centavos inteiros: total do mês, desconto de
  caixa, lista de categorias e lista de lojas (cada uma com nome e subtotal;
  a loja ausente vem com `name: null` e a tela escreve "Sem loja informada").
- **Mês de calendário em Brasília.** O mês corrente sai de `dateInSaoPaulo` e do
  `Clock` injetável (o e2e fixa o instante). `Purchase.date` é `@db.Date`, então
  o recorte é do dia 1 ao último dia do mês, por data, sem hora.
- **Só compras `CONFIRMED` do próprio usuário (RN07, RN21).** O filtro de status
  e de `userId` vive no repository, em toda consulta.
- **Regra do valor do item e do desconto de caixa não é copiada.** Hoje ela está
  em `purchases/purchase-calculations.ts`. Como um módulo não importa arquivo
  interno de outro, a Tarefa 1 move esse cálculo puro, com seu teste, para
  `common/` e os dois módulos passam a usá-lo.
- **Premium vem do `SubscriptionsService`.** Ganha `isPremium(userId)`, que usa
  `premium.ts` e o `Clock`; o `SubscriptionsModule` passa a exportar o service.
  Não usamos `PremiumGuard`: o limite do gratuito é regra de service, porque a
  rota é a mesma e só o recorte muda (`architecture.md` §2.1).
- **Erros:** `month` com formato inválido ou no futuro → 400 com mensagem; mês
  anterior pedido por usuário gratuito → 403 com o convite ao premium. Nada do
  mês bloqueado é lido do banco.
- **Ordem calculada no service:** cada lista sai da data de compra mais recente
  do mês para a mais antiga (empate pelo nome, sem acento); "Desconto de caixa"
  é campo à parte e a tela o põe por último.
- **Tela em `features/summary/`**, rota `/resumo` dentro de `RequireSession`,
  carregada sob demanda, com link na página inicial. O mês escolhido fica só no
  estado do componente: recarregar volta ao mês corrente (CA do abandono).
  Segue `docs/design-tokens.md` e o rascunho `docs/prototipo/telas/resumo.html`.
- **Chamada pela camada `api/` da feature**, com o `request` de `shared/http`; o
  tipo da resposta é escrito a partir do `/docs-json`.

## Tarefas

- [x] **Tarefa 1 — Devolver o resumo do mês corrente na API**
  - Cobre: CA1, CA2, CA3, CA7, CA8
  - Teste primeiro: com compras confirmadas no mês corrente, `GET /summary`
    devolve o total e os subtotais por categoria e por loja; rascunhos e compras
    de outro usuário ficam de fora; com desconto de caixa, a soma dos subtotais
    mais o desconto (negativo) é igual ao total, sem ratear o desconto entre os
    itens; compras sem loja somam numa única linha de nome nulo; item de
    categoria personalizada (`ownerId` preenchido) segue contado sob o nome
    dela. Falha porque a rota não existe.
  - Arquivos previstos: `apps/api/src/summary/` (module, controller, service,
    repository, dto), `apps/api/src/app.module.ts`, `apps/api/src/common/`
    (cálculo movido de `purchases/purchase-calculations.ts` e seu teste),
    `apps/api/src/purchases/` (importa o cálculo de `common/`),
    `apps/api/test/summary-month.e2e-spec.ts`

- [x] **Tarefa 2 — Ordenar as listas e escolher o mês na API**
  - Cobre: CA9, CA10, CA11
  - Teste primeiro: cada lista sai pela data da compra mais recente do mês, com
    empate pelo nome; uma compra de 31/08 e outra de 01/09 aparecem só no mês de
    cada uma, com o `Clock` fixado em UTC; `month` mal formado ou futuro devolve
    400. Falha porque a ordem é a do banco e a rota só conhece o mês corrente.
  - Arquivos previstos: `apps/api/src/summary/` (dto da query, service,
    repository e teste unitário) e `apps/api/test/summary-month-param.e2e-spec.ts`

- [x] **Tarefa 3 — Bloquear os meses anteriores para o usuário gratuito**
  - Cobre: CA5, CA6
  - Teste primeiro: o gratuito recebe 403 com o convite ao pedir mês anterior e
    nenhum dado sai; o premium recebe o mesmo formato do mês corrente; o premium
    expirado volta a ser barrado. Falha porque hoje qualquer usuário lê qualquer
    mês.
  - Arquivos previstos: `apps/api/src/subscriptions/` (service, repository,
    module e testes), `apps/api/src/summary/` (module, service) e
    `apps/api/test/summary-premium.e2e-spec.ts`

- [ ] **Tarefa 4 — Abrir a tela do resumo do mês corrente**
  - Cobre: CA1, CA2, CA4, CA12
  - Teste primeiro: o link da página inicial leva a `/resumo`, que mostra o
    total, as duas listas, "Sem loja informada" e a linha de desconto de caixa
    por último; sem compras mostra "nenhuma compra registrada neste mês"; sem
    sessão vai ao login. Falha porque a rota não existe.
  - Arquivos previstos: `apps/web/src/app/routes.tsx` e `routes.test.tsx`,
    `features/auth/pages/HomePage.tsx`, `features/summary/api/` (chamada e
    hook), `features/summary/pages/SummaryPage.tsx` e seu teste

- [ ] **Tarefa 5 — Navegar entre os meses na tela**
  - Cobre: CA5, CA6, CA11
  - Teste primeiro: a seta ‹ mostra o mês anterior para o premium e o convite
    ao premium, com link para `/assinatura`, para o gratuito; a seta › fica
    desabilitada no mês corrente. Falha porque a tela não tem setas.
  - Arquivos previstos: `features/summary/` (api, tela, formatação do mês e
    testes)

- [ ] **Tarefa 6 — Tratar a falha de carregamento**
  - Cobre: CA13
  - Teste primeiro: com a rede ou o servidor falhando, a tela mostra uma
    mensagem clara com "Tentar de novo", sem total nem listas; ao tentar de novo
    com sucesso, o resumo aparece. Falha porque o erro ainda não tem tratamento.
  - Arquivos previstos: `features/summary/` (hook, tela e testes)

<!-- ⚠️ Confira antes de aprovar: TODO critério de aceite da spec aparece em alguma
     tarefa? -->

## Critérios sem tarefa

-
