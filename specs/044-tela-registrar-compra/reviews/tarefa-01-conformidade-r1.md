# Parecer de Conformidade — Tarefa 1

**Veredito:** APROVADO

## Critérios verificados
Os caminhos são relativos a `/home/felipe/topicos-especiais/pyla/apps/web/src/`.

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA18: compras na ordem da API, com data, loja ou "Sem loja informada", total e quantidade de itens; abrir o detalhe ou registrar outra | atendido (os links estão prontos; as telas de destino são de outras tarefas) | features/purchases/pages/PurchaseListPage.tsx:12-48, 52-94; teste em PurchaseListPage.test.tsx:34-66 |
| CA19: lista vazia com convite para registrar a primeira | atendido | features/purchases/pages/PurchaseListPage.tsx:77-84; teste em PurchaseListPage.test.tsx:68-78 |
| CA22 (lista): mensagem e botão para tentar de novo | atendido | features/purchases/pages/PurchaseListPage.tsx:66-75, features/purchases/api/usePurchases.ts:14-36; teste em PurchaseListPage.test.tsx:80-93 |
| CA23 (lista): sem sessão vai ao login | atendido | app/routes.tsx:21-34 (`/compras` dentro de `RequireSession`); teste em PurchaseListPage.test.tsx:95-101 |
| Link "Minhas compras" na área interna (decisão do plano) | atendido | features/auth/pages/HomePage.tsx:39-41; teste em HomePage.test.tsx:16-20 |
| CA20, CA21 e os demais critérios | fora desta tarefa | — |

Verificações executadas em `/home/felipe/topicos-especiais/pyla/apps/web`:
- `npm test`: 11 arquivos e 148 testes passaram.
- `npm run lint`: nenhum apontamento na saída.
- Build: em vez de `npm run build`, rodei `tsc -b --noEmit` (saída 0) e `vite build` com `--outDir` no scratchpad, para não escrever no repositório. O build concluiu.

As pastas `apps/api/reports` e `apps/api/research_notes` foram ignoradas.

## Apontamentos

Nenhum.

Observação, que não é apontamento: `/compras/nova` e `/compras/:id` ainda não têm rota. Os links da lista só funcionarão depois das Tarefas 2 e 3.
