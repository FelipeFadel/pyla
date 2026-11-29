# Parecer de Código — Tarefa 1

**Veredito:** APROVADO

Revisado com `git diff --cached 02ee545`, contra `c:\Users\Usuário\pyla\docs\architecture.md`. Os desvios que o plano já assume (`Payment.amountCents` no lugar de `amount` decimal, sem `gatewayReference`, `planId` e `priceCents` no pedido) não foram contados como apontamento.

## Apontamentos (bloqueiam)
Nenhum.

O que verifiquei:
- **Regra de premium.** `apps/api/src/subscriptions/premium.ts` é uma função pura e segue a §5.1 ao pé da letra: ACTIVE ou CANCELED, com `now < currentPeriodEnd`. Ela recebe `now` como parâmetro, então o `Clock` continua com quem chama.
- **Sem duplicação.** Procurei `isPremium`, `PremiumGuard` e `currentPeriodEnd` no repositório e não há outra regra de premium.
- **Import do enum.** `generated/prisma/enums.js` não é o Prisma Client. O repositório já usa esse padrão (`plans.controller.ts`, `purchase-mapper.ts`), então não fere a §2.1.
- **Dinheiro.** Está em centavos inteiros (`priceCents`, `amountCents`), como pede a §5.1.
- **Migration.** Bate com o schema: `prisma migrate diff --from-config-datasource --to-schema` dá "empty migration", e `migrate status` diz "up to date". As assinaturas que já existem ficam `ACTIVE` com período nulo, ou seja, não premium. Isso confere com o plano.
- **Teste.** `premium.spec.ts` testa só entrada e saída, sem detalhe de implementação. Cobre os 5 casos do plano e mais dois: o instante exato do fim do período e "sem assinatura".
- **Testes e lint.** `npm test -w apps/api` passou (23/23). `npm run lint -w apps/api` não acusou nada.

**e2e (`npm run test:e2e -w apps/api`): o resultado não serve para avaliar.** Três execuções seguidas falharam com contagens diferentes: 95, 58, e 19 depois 6 com o mesmo arquivo isolado. Os erros são `POST /auth/register` devolvendo 400, e `Store_userId_fkey` e `PurchaseItem_productId_fkey` violadas no `deleteMany` da limpeza. Nenhum deles envolve as tabelas novas, e nenhum teste e2e cria `SubscriptionOrder` ou `Payment`. `test/roles.e2e-spec.ts` sozinho passou (9/9). Como a falha muda a cada execução, o mais provável é outro processo usando o mesmo Postgres local ao mesmo tempo, talvez o revisor de conformidade em paralelo. Não atribuo a falha ao diff, mas **vale rodar o e2e de novo com o banco livre antes do commit**.

## Sugestões (não bloqueiam)
- **`paidAt` ficou de fora.** O `Payment` não tem `paidAt`, que está na §5.1 e no ER, e ganhou `statusDetail` e `createdAt`. O plano lista esses campos, mas só registra `amount` e `gatewayReference` como pendências do fechamento. Sugiro juntar `paidAt`, `statusDetail`, `planId` e `priceCents` do pedido na mesma atualização da §5.1. Senão a arquitetura continua errada nesses campos.
- **Falta índice em `SubscriptionOrder.userId`.** O Postgres não indexa chave estrangeira sozinho, e as Tarefas 2 e 3 vão buscar o pedido pendente por usuário. Um `@@index([userId, status])` resolve. Hoje o volume é pequeno, então não tem prejuízo concreto agora.
- **Comentário acoplado.** Em `apps/api/prisma/schema.prisma`, o comentário "Criação + 24h, calculado pelo Clock" amarra o schema a uma classe da aplicação. "Criação + 24h" já basta.

## Observações fora do escopo deste diff
- **Isolamento dos e2e.** Os arquivos e2e limpam o banco com `deleteMany` global (ex.: `test/plans-create.e2e-spec.ts:25-28`, que apaga `user` sem apagar `store`). Isso quebra quando duas execuções compartilham o banco, ou quando um arquivo deixa sobra que o outro não limpa. A revisão da Tarefa 3 da Issue #2 (`c:\Users\Usuário\pyla\specs\002-criar-conta-e-autenticar\reviews\tarefa-03-codigo-r1.md`) já apontou o mesmo problema. Candidato a Issue de manutenção.
