# Parecer de Código — Tarefa 10 (cópia só com data e retomada com envio pendente)

**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)
1. **Retomar antes de a resposta chegar ainda permite duplicar a compra** — `features/purchases/pages/NewPurchasePage.tsx:101-110`
   - Sequência: confirmar, sair da tela, voltar e clicar em "Retomar" com o POST ainda pendente. A cópia ainda existe, então o formulário é restaurado.
   - Depois o POST tem sucesso. A instância antiga apaga a cópia, mas a tela nova continua com todos os itens e com a própria trava de envio livre. "Confirmar compra" grava a mesma compra outra vez.
   - Regra: o apontamento aceito na triagem, "retomar com envio pendente pode duplicar a compra" (`specs/044-tela-registrar-compra/reviews/tarefa-10-decisoes-r1.md`). A arquitetura não tem regra específica.
   - Prejuízo concreto: compra duplicada no gasto da pessoa, sem aviso, e a #13 (corrigir ou excluir) está fora do escopo.
   - A correção atual cobre só a ordem inversa (a resposta chega e depois vem o clique), que é a única testada, em "não retoma a compra que foi gravada enquanto a pergunta estava na tela".

## Sugestões (não bloqueiam)
- Quando a cópia sumiu, "Retomar" abre o formulário em branco sem explicar. Um aviso de que a compra já foi salva evitaria a impressão de perda.
- A parte da cópia só com data está correta e coberta por testes; não há o que ajustar.

## Observações fora do escopo deste diff
- A falha intermitente de `SubscriptionPage.test.tsx:63` já aparece no parecer da rodada 1 da tarefa 10. É candidata a Issue de manutenção, porque o CI exige a suíte verde.

---

Preâmbulo do parecer conjunto (tarefas 4, 6, 8 e 10):

Revisão de código, rodada 2, conjunta. Base: `git diff ad167fb4e0597a0f2c2277b319da42d588013eec -- apps`. Há apontamentos nas tarefas 4 e 10. Os dois foram deduzidos pela leitura do código, não reproduzidos em teste. Como é a rodada 2, apontamento aceito na triagem faz o fluxo parar e escalar.

Verificações em `/home/felipe/topicos-especiais/pyla/apps/web`:
- `npm test`: 297 passaram e 1 falhou, em `src/features/subscription/pages/SubscriptionPage.test.tsx:63`. O arquivo está fora do diff e passou isolado (9/9).
- `npm run lint` e `npx tsc -b --noEmit`: saída 0.
- Não alterei arquivos nem encerrei servidores.

Os caminhos abaixo partem de `/home/felipe/topicos-especiais/pyla/apps/web/src/`.
