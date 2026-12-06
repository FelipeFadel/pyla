# Parecer de Conformidade — Tarefa 10

**Veredito:** APONTAMENTOS

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA14: com itens guardados há até 7 dias, a tela pergunta se quer retomar ou descartar | atendido | `apps/web/src/features/purchases/pages/NewPurchasePage.tsx:169-177`, `apps/web/src/features/purchases/components/ResumePrompt.tsx`; testado com 1 dia e exatamente 7 dias |
| CA14: retomar deixa o formulário como estava (data, loja, itens, total pago) | atendido | `apps/web/src/features/purchases/pages/NewPurchasePage.tsx:97-103` |
| CA14: descartar apaga o que foi guardado e abre em branco | atendido | `apps/web/src/features/purchases/pages/NewPurchasePage.tsx:105-108` |
| CA15: cópia sem alteração há mais de 7 dias é apagada sem perguntar | atendido | `apps/web/src/features/purchases/pages/purchaseCopy.ts:65,71-82`; perguntar ou retomar não renova o prazo |
| CA15: conteúdo ilegível é apagado sem perguntar | atendido | `apps/web/src/features/purchases/pages/purchaseCopy.ts:29-64` |
| CA15: só esses casos apagam a cópia sem perguntar | não atendido para a cópia em que só a data foi alterada (apontamento 1) | `apps/web/src/features/purchases/pages/purchaseCopy.ts:66-67` |
| CA16 e CA17, que a tarefa não pode quebrar | atendido | chave por usuário e acesso ao `localStorage` dentro de `try`, em `purchaseCopy.ts` |
| Testes (`npm test` em `apps/web`) | 287 de 288 passaram. A falha foi em `features/subscription/pages/SubscriptionPage.test.tsx:63`, arquivo fora do diff. Rodado de novo junto com `NewPurchasePage.test.tsx`, passou tudo (97 de 97), o que indica teste instável | |

## Apontamentos
1. **Uma cópia legível e dentro do prazo, em que a pessoa só alterou a data, é apagada sem perguntar.** — `apps/web/src/features/purchases/pages/purchaseCopy.ts:66-67`
   Critério violado: CA13, "o que foi lançado (data, loja, itens e total pago) fica guardado no navegador"; CA15, que só manda apagar sem perguntar os "itens guardados sem alteração há mais de 7 dias, ou um conteúdo guardado ilegível".
   Evidência: `readForm` devolve `items.length > 0 || storeName.trim() || paidTotal.trim() ? copy.form : undefined`, e `loadPurchaseCopy` chama `removePurchaseCopy` quando o retorno é `undefined`. A data fica fora da condição. Assim, quem muda a data para um dia anterior, fecha a aba e volta perde essa data sem ser perguntado, embora a tarefa 9 a tenha gravado. O descarte por "sem item, loja nem total" é uma terceira razão para apagar, que a spec não prevê, e o `it.each` dos testes só o cobre com a data junto de campos vazios (`date: '2026-12-01'`, caso "sem item, loja nem total"). Ou seja, o teste fixa justamente a perda de uma data diferente de hoje.
   Ressalva para a triagem: o CA14 fala em "itens guardados", então a spec não diz com clareza o que fazer com uma cópia sem itens. A implementação já pergunta quando há só loja ou só total. Não perguntar por uma cópia totalmente vazia (por exemplo, um item inserido e depois removido) parece razoável. O ponto em aberto é a data alterada sozinha, e cabe ao usuário decidir.

Arquivos relevantes (nenhum foi alterado por esta revisão):
- /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/purchaseCopy.ts
- /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.tsx
- /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/pages/NewPurchasePage.test.tsx
- /home/felipe/topicos-especiais/pyla/apps/web/src/features/purchases/components/ResumePrompt.tsx
- /home/felipe/topicos-especiais/pyla/specs/044-tela-registrar-compra/spec.md
=== tarefa-09-decisoes-r1.md
# Decisões — Tarefa 9, rodada 1

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Sugestão promovida: o TODO deve apontar para a Issue do rascunho no servidor | código | aceito | |

**Desvio do fluxo, por decisão do usuário (economia de tokens):** as correções da rodada 2 das tarefas 4, 6, 8, 9 e 10 são feitas por um único implementador e revisadas em um só diff.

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
