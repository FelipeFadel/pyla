# Parecer de Conformidade — Tarefa 2

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA20: detalhe com data e loja | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/PurchaseDetailPage.tsx:46-53`; teste em `PurchaseDetailPage.test.tsx:79-92` e `127-132` (sem loja) |
| CA20: cada item com produto, categoria, quantidade, tamanho, unidade, preço cheio, desconto e valor | atendido | `PurchaseDetailPage.tsx:21-40`; teste em `PurchaseDetailPage.test.tsx:94-113` |
| CA20: soma dos itens, desconto de caixa e total | atendido | `PurchaseDetailPage.tsx:62-70`; teste em `PurchaseDetailPage.test.tsx:79-92` (valores da API, sem recálculo) |
| Convenção: unidades kg, g, L, mL e un; quantidade e tamanho com até 3 casas | atendido | `PurchaseDetailPage.tsx:7-10`; teste em `PurchaseDetailPage.test.tsx:95-125` |
| CA21: compra inexistente, de outro usuário (404) ou id inválido (400) mostra "Compra não encontrada" com link para a lista | atendido | `PurchaseDetailPage.tsx:82-100`; teste em `PurchaseDetailPage.test.tsx:134-148` |
| CA22 (detalhe): falha mostra a mensagem e botão para tentar de novo | atendido | `PurchaseDetailPage.tsx:98-111` e `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/api/usePurchase.ts:34-37`; teste em `PurchaseDetailPage.test.tsx:150-163` |
| CA23 (detalhe): sem sessão vai ao login | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/app/routes.tsx:35-40` (dentro do `RequireSession`); teste em `PurchaseDetailPage.test.tsx:176-181` |

## Apontamentos

Testes executados com `npm test` em `/home/felipe/topicos-especiais/pyla/apps/web`: 13 arquivos e 165 testes passaram.
