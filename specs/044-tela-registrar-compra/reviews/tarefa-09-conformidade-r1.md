# Parecer de Conformidade — Tarefa 9

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA13: data, loja, itens e total pago ficam guardados no navegador ao fechar ou recarregar a aba, navegar ou expirar a sessão, sem envio à API | atendido. A gravação ocorre a cada alteração, então não depende de evento de saída. Fechar a aba e expirar a sessão não têm teste próprio; a cobertura vem da gravação contínua. | /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.tsx:82 ; teste em /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.test.tsx:997 |
| CA16: outro usuário não vê nem apaga os itens guardados | atendido quanto à chave por usuário e a não alterar nem apagar. O "não vê" na retomada só pode ser exercitado na tarefa 10, porque hoje a tela não lê cópia nenhuma. | /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/purchaseCopy.ts:7 ; /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.tsx:49 ; teste em /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.test.tsx:1050 |
| CA17: sem permissão para guardar dados, o registro funciona normalmente | atendido | /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/purchaseCopy.ts:10-26 ; teste em /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.test.tsx:1063 |
| CA9 (parte desta tarefa): compra gravada apaga o que foi guardado no navegador | atendido, inclusive quando a pessoa sai da tela antes da resposta. A cópia é mantida se o envio falha. | /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/api/useCreatePurchase.ts:28 ; /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.tsx:112 ; testes em /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.test.tsx:1080, 1095, 1105 e 1119 |
| CA14 e CA15: retomar, descartar e vencimento | fora desta tarefa (tarefa 10) | - |

## Apontamentos

Testes: `npm test` em /home/felipe/topicos-especiais/pyla/apps/web passou, com 18 arquivos e 265 testes. Nenhum arquivo foi alterado por esta revisão e os servidores de desenvolvimento não foram tocados.
