# Plano — Issue #5

## Decisões técnicas

- **Só `apps/web`.** Sem API, banco ou `fetch` novo.
- **Rota `/comparar`** em `app/routes.tsx`, carregada sob demanda e dentro de
  `RequireSession`. Link "Comparar preços" na página inicial.
- **Feature nova `features/compare/`:** a conta fica em um módulo puro
  (`unitCost.ts`), separado da tela (`pages/CompareUnitCostPage.tsx`).
- **Leitura de números compartilhada:** `parseCents` e `parseMillis` saem de
  `features/purchases/itemValues.ts` para `shared/`, para as duas features
  usarem a mesma regra.
- **Conta exata com inteiros:** preço em centavos e tamanho em milésimos de g,
  mL ou unidade. Os custos são comparados por multiplicação cruzada com
  `BigInt`; o arredondamento existe só na exibição.
- **Limites de preço e tamanho:** os mesmos do registro de item.
- **Estado:** só em memória, no componente. O resultado é derivado dos campos,
  nunca guardado.

## Tarefas

- [x] **Tarefa 1 — Abrir a tela de comparação**
  - Cobre: CA1, CA12, CA13
  - Teste primeiro: o link da página inicial leva a `/comparar` com dois produtos
    em branco; sem sessão vai ao login; remontar a tela volta em branco. Falha
    porque a rota não existe.
  - Arquivos previstos: `app/routes.tsx`, `app/routes.test.tsx`,
    `features/auth/pages/HomePage.tsx`,
    `features/compare/pages/CompareUnitCostPage.tsx` e seu teste

- [x] **Tarefa 2 — Calcular o custo por unidade-base**
  - Cobre: CA2, CA3, CA4
  - Teste primeiro: os exemplos do açúcar, de mL com L e dos ovos mostram o
    custo por kg, L ou unidade com o mais barato destacado. Falha porque não há
    cálculo.
  - Arquivos previstos: `features/compare/unitCost.ts` e seu teste, a tela e seu
    teste, `shared/` (leitura de números), `features/purchases/itemValues.ts`

- [x] **Tarefa 3 — Validar os campos**
  - Cobre: CA6, CA7
  - Teste primeiro: ao sair de um campo vazio, zero, negativo, não numérico ou
    de contagem fracionada, a mensagem aparece nele e não há resultado. Falha
    porque não há mensagens.
  - Arquivos previstos: `features/compare/` (validação, tela e testes)

- [x] **Tarefa 4 — Atualizar o resultado conforme os campos**
  - Cobre: CA5, CA8
  - Teste primeiro: editar um campo recalcula; apagar remove o resultado;
    famílias diferentes mostram a mensagem de incompatibilidade sem custos.
    Falha porque famílias diferentes ainda não são recusadas.
  - Arquivos previstos: `features/compare/` (cálculo, tela e testes)

- [ ] **Tarefa 5 — Tratar empate e valores muito próximos**
  - Cobre: CA9, CA10
  - Teste primeiro: custos exatamente iguais indicam empate com todos
    destacados; custos que se confundem com 2 casas aparecem com 4. Falha porque
    só há um destaque e 2 casas.
  - Arquivos previstos: `features/compare/` (cálculo, tela e testes)

- [ ] **Tarefa 6 — Adicionar e remover produtos**
  - Cobre: CA11
  - Teste primeiro: a lista vai de 2 a 10 e o resultado só aparece com todos
    válidos. Falha porque não há os botões.
  - Arquivos previstos: `features/compare/pages/CompareUnitCostPage.tsx` e seu
    teste

## Critérios sem tarefa

Nenhum.
