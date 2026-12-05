# Parecer de Código — Tarefa 8 (2xx ilegível e aviso de incerteza)

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.
- A mudança no cliente HTTP vale para todas as telas. Conferi a API: o interceptor sempre devolve `{ data }` e o único DELETE usado pelo front responde 204, então nenhum sucesso legítimo passa a falhar.
- Mover `setFailure(undefined)` para depois das validações mantém o aviso quando o reenvio é barrado.

## Sugestões (não bloqueiam)
- Um 2xx ilegível vira `NetworkError`, com a mensagem "Não foi possível conectar... tente de novo". Em telas que mostrem esse texto numa escrita, ele convida a repetir algo que o servidor pode já ter feito.

---

Preâmbulo do parecer conjunto (tarefas 4, 6, 8 e 10):

Revisão de código, rodada 2, conjunta. Base: `git diff ad167fb4e0597a0f2c2277b319da42d588013eec -- apps`. Há apontamentos nas tarefas 4 e 10. Os dois foram deduzidos pela leitura do código, não reproduzidos em teste. Como é a rodada 2, apontamento aceito na triagem faz o fluxo parar e escalar.

Verificações em `/home/felipe/topicos-especiais/pyla/apps/web`:
- `npm test`: 297 passaram e 1 falhou, em `src/features/subscription/pages/SubscriptionPage.test.tsx:63`. O arquivo está fora do diff e passou isolado (9/9).
- `npm run lint` e `npx tsc -b --noEmit`: saída 0.
- Não alterei arquivos nem encerrei servidores.

Os caminhos abaixo partem de `/home/felipe/topicos-especiais/pyla/apps/web/src/`.
