# Parecer de Conformidade — Tarefa 4

**Veredito:** APONTAMENTOS

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA3: sem produto, e produto novo sem categoria | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/itemForm.ts:83-90` |
| CA3: quantidade, tamanho ou preço ausentes, não numéricos ou menores ou iguais a zero | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/itemForm.ts:92-120` |
| CA3: desconto negativo ou maior que o valor cheio | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/itemForm.ts:122-141` |
| CA3: limites de tamanho da #3 por campo (nome 80, quantidade, tamanho, preço, desconto) | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/itemForm.ts:42-47` |
| CA3: limite de tamanho da #3 de 100 itens por compra | não atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.tsx:24-37` |
| CA3: item inválido não entra e cada campo com problema mostra a sua mensagem | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/components/ItemForm.tsx:60-69`; testes em `NewPurchasePage.test.tsx` |
| CA4: editar reflete na lista e na soma | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.tsx:24-32` |
| CA4: remover reflete na lista e na soma | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.tsx:39-42` |
| Pedido junto da tarefa: id estável no lugar de `key={index}` | atendido | `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/components/DraftItemList.tsx:23-24` |
| Pedido junto da tarefa: estabilizar testes lentos ou instáveis | atendido nesta execução (17 arquivos, 231 testes passando, 67 s). Foi uma única rodada, o que não prova estabilidade sob carga | `/home/felipe/topicos-especiais/pyla/apps/web/vite.config.ts:13`, `/home/felipe/topicos-especiais/pyla/apps/web/src/test/setup.ts:6` |

## Apontamentos
1. **O 101º item entra na lista, sem mensagem.** O limite de 100 itens por compra não é conferido na inserção — `/home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.tsx:24-37`
   Critério violado: CA3, "limite de tamanho da #3 excedido [...] quando a pessoa tenta inseri-lo, então ele não entra na lista". A spec da #3 (`/home/felipe/topicos-especiais/pyla/specs/003-registrar-compra/spec.md:64`) diz: "**Limites de tamanho (valem em CA13):** [...] até 100 itens por compra".
   Evidência: `submitItem` acrescenta o item sem olhar `current.length`. `readItem` confere só os campos do item, e nenhum teste cobre o caso. A API recusa a compra com mais de 100 itens (`ITEMS_MAX`, em `apps/api/src/purchases/dto/create-purchase.dto.ts`), então a pessoa só descobriria ao confirmar. As tarefas 5 a 10 do plano não citam esse limite.
   Ressalva para a triagem: o CA3 fala em "item incompleto ou inválido" e em mensagem por campo, e este é um limite da compra, não de um campo. Se a leitura for que o CA3 só cobre limites de campo, cabe recusar o apontamento.
=== tarefa-06-conformidade-r1.md

---

Preâmbulo do parecer conjunto (tarefas 4, 6, 8 e 10):

=== tarefa-04-decisoes-r1.md
# Decisões — Tarefa 4, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | O 101º item entra na lista sem mensagem (CA3) | conformidade | aceito | |

**Desvio do fluxo, por decisão do usuário (economia de tokens):** as correções da rodada 2 das tarefas 4, 6, 8, 9 e 10 são feitas por um único implementador e revisadas em um só diff.
=== tarefa-06-decisoes-r1.md
# Decisões — Tarefa 6, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Botão reabilitado antes de o detalhe abrir permite segundo envio (CA10) | conformidade | aceito | |
| 2 | Confirmar é bloqueado com item em edição (CA9) | conformidade | recusado | O bloqueio evita salvar a compra com o valor antigo de um item que ainda está em edição. |

**Desvio do fluxo, por decisão do usuário (economia de tokens):** as correções da rodada 2 das tarefas 4, 6, 8, 9 e 10 são feitas por um único implementador e revisadas em um só diff.
=== tarefa-08-decisoes-r1.md
# Decisões — Tarefa 8, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Conexão cai na leitura de resposta 2xx e a tela não mostra nada (CA12) | conformidade | aceito | |
| 2 | Sugestão promovida: reenvio barrado apaga o aviso de compra incerta | código | aceito | |

**Desvio do fluxo, por decisão do usuário (economia de tokens):** as correções da rodada 2 das tarefas 4, 6, 8, 9 e 10 são feitas por um único implementador e revisadas em um só diff.
=== tarefa-10-decisoes-r1.md
# Decisões — Tarefa 10, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Cópia em que só a data mudou é apagada sem perguntar (CA13, CA15) | conformidade | aceito | |
| 2 | Sugestão promovida: retomar com envio pendente pode duplicar a compra | código | aceito | |

**Desvio do fluxo, por decisão do usuário (economia de tokens):** as correções da rodada 2 das tarefas 4, 6, 8, 9 e 10 são feitas por um único implementador e revisadas em um só diff.
=== tarefa-04-conformidade-r1.md
