# Parecer de Conformidade — Tarefa 7

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA8: total pago maior que a soma não é enviado e a tela diz o que corrigir | atendido | apps/web/src/features/purchases/pages/NewPurchasePage.tsx:35-37, 81; teste em NewPurchasePage.test.tsx:822-840 (inclui o limite: total igual à soma é enviado) |
| CA8: data futura (dia em `America/Sao_Paulo`) não é enviada e a tela diz o que corrigir | atendido | NewPurchasePage.tsx:28, 81, 119; teste em NewPurchasePage.test.tsx:805-820 |
| CA8: data vazia não é enviada e a tela diz o que corrigir | atendido | NewPurchasePage.tsx:26, 81, 119; teste em NewPurchasePage.test.tsx:805-820 |
| CA8: compra sem nenhum item não é enviada e a tela diz o que corrigir | atendido | NewPurchasePage.tsx:30, 81, 161; teste em NewPurchasePage.test.tsx:791-803 |

## Apontamentos

Testes: `npm test` em `/home/felipe/topicos-especiais/pyla/apps/web`, 18 arquivos e 251 testes, todos passando. Não rodei os testes novos contra o código anterior, então a fase RED não foi verificada por execução. Nenhum arquivo foi alterado e os servidores de desenvolvimento não foram tocados.
