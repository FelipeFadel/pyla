# Parecer de Código — Tarefa 4 (limite de 100 itens)

**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)
1. **A mensagem de limite reaparece sozinha depois de uma inserção bem-sucedida** — `features/purchases/pages/NewPurchasePage.tsx:160-163` e `:249`
   - Causa: `insertedWhenFull` só passa a `true` e nunca volta a `false`. Remover um item apenas esconde a mensagem pela condição de renderização.
   - Sequência: com 100 itens, tentar o 101º (a mensagem aparece), remover um (ela some) e inserir de novo. O item entra, a lista volta a 100 e o `role="alert"` "A compra aceita no máximo 100 itens." reaparece.
   - Regra: a arquitetura não tem regra específica; é defeito de estado de UI (§4). O CA3 pede mensagem para o item recusado.
   - Prejuízo concreto: a pessoa lê um erro logo após uma inserção que funcionou e pode achar que o item não entrou.
   - Cobertura: o teste para na remoção e não insere de novo.

## Sugestões (não bloqueiam)
- `ITEMS_MAX` poderia ficar junto dos outros limites da #3, em `features/purchases/itemForm.ts`.

---

Preâmbulo do parecer conjunto (tarefas 4, 6, 8 e 10):

Revisão de código, rodada 2, conjunta. Base: `git diff ad167fb4e0597a0f2c2277b319da42d588013eec -- apps`. Há apontamentos nas tarefas 4 e 10. Os dois foram deduzidos pela leitura do código, não reproduzidos em teste. Como é a rodada 2, apontamento aceito na triagem faz o fluxo parar e escalar.

Verificações em `/home/felipe/topicos-especiais/pyla/apps/web`:
- `npm test`: 297 passaram e 1 falhou, em `src/features/subscription/pages/SubscriptionPage.test.tsx:63`. O arquivo está fora do diff e passou isolado (9/9).
- `npm run lint` e `npx tsc -b --noEmit`: saída 0.
- Não alterei arquivos nem encerrei servidores.

Os caminhos abaixo partem de `/home/felipe/topicos-especiais/pyla/apps/web/src/`.
