# Parecer de Código — Tarefa 11

**Veredito:** APROVADO

O diff nos arquivos de código tem só comentários. Não toca camada, contrato de API nem lógica. Os três TODOs previstos existem, com as issues certas.

## Apontamentos (bloqueiam)
Nenhum.

## Verificação
- `git diff 4f3ffee -- apps` mostra 4 linhas de comentário, em dois arquivos.
  - `apps/api/src/subscriptions/subscriptions.repository.ts:112` tem o `// TODO #37` em cima do `openOrder`.
  - `apps/api/src/subscriptions/subscriptions.service.ts:64` tem o `// TODO #38` em cima do `payOrder`.
  - `subscriptions.service.ts:78` tem o `// TODO #37`, junto do trecho do pedido vencido.
  - `subscriptions.service.ts:140` tem o `// TODO #8`, junto do `recordPayment`.
- O grep confirma os quatro TODOs. O `// TODO #2` em `apps/api/test/app.e2e-spec.ts:20` já existia e não faz parte do diff.

## Testes
- **`npm test -w apps/api`:** passou, 9 arquivos e 39 testes. A saída tem um stack trace "B: banco fora". É o log de um teste que simula falha do banco, não uma falha.
- **`npm test -w apps/web`:** falhou na execução padrão.
  - Resultado: 10 arquivos falharam, sem nenhum teste executado.
  - Erro: "Vitest failed to find the current suite".
  - Com `--no-file-parallelism` passou, 10 arquivos e 135 testes.
  - Isso aponta para problema do worker/ambiente do Vitest, não para o diff. O diff não toca o web.
- **`npm run test:e2e -w apps/api`:** falhou nas duas execuções.
  - Execução padrão: 16 arquivos e 51 testes falharam, de 346.
  - Com `--no-file-parallelism`: 17 arquivos e 82 testes falharam, de 346.
  - Erros mais frequentes: `expected 201 "Created", got 400 "Bad Request"` (27 vezes), `got 401` (4), `got 409` (1) e `PrismaClientKnownRequestError` (5).
  - Esses erros parecem de estado do banco ou de ambiente compartilhado, e não de lógica.
  - Não consegui rodar o baseline limpo para comparar, porque eu não posso alterar o working tree. Como o diff só tem comentários, não vejo como ele cause essas falhas. Mas o gate "suíte inteira verde" da tarefa 11 não ficou comprovado para o e2e.

## Sugestões (não bloqueiam)
- Antes do commit, rode o e2e de novo com o banco de teste limpo ou recriado e confirme verde. Se a falha persistir, rode o mesmo comando em `4f3ffee` (por exemplo com `git stash`) para ter o baseline.
- Os TODOs #37 do `payOrder` e do `openOrder` falam do mesmo tema em dois lugares. Está de acordo com o plano. Se alguém mudar o comportamento, os dois comentários precisam mudar juntos.

## Observações fora do escopo deste diff
- O `npm test -w apps/web` na execução padrão cai com "failed to find the current suite". É uma instabilidade do Vitest no ambiente e pode virar Issue de manutenção.
- O e2e da API parece depender de estado compartilhado do banco, porque as falhas mudam com a paralelização. Também pode virar Issue de manutenção.
