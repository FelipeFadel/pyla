# Parecer de Código — Tarefa 3

**Veredito:** APROVADO

Rodei `npm test -w apps/api`: 25 de 25 passaram. `npm run lint -w apps/api` terminou sem avisos. Não rodei o e2e, como pedido.

## Apontamentos (bloqueiam)
Nenhum.

Conferi cada ponto de atenção contra o diff e o `docs/architecture.md` §2.1:
- **Camadas:** o controller só ajusta o status (`res.status(created ? 201 : 200)`) e devolve `order`. O service decide o 409 e não importa Prisma. O repository é o único que chama o `PrismaService`. O interceptor global ainda envolve a resposta em `{ data }`, porque o `passthrough` mantém o retorno do handler.
- **Transação:** `$transaction` com `Serializable` cobre a leitura da assinatura, a leitura do pendente e a criação, e o retry só trata `P2034`. Os demais erros são relançados, então nada é engolido em silêncio.
- **Regra de premium:** usa `isPremium` de `premium.ts` e não duplica a regra.
- **Índice:** o `@@index([userId, status])` bate com a migration `CREATE INDEX "SubscriptionOrder_userId_status_idx"`. Isso fecha a sugestão 2 da Tarefa 1.
- **Mensagem do 409:** "Sua assinatura já está ativa." está em português e passa pelo filtro global. O `@ApiResponse` 200 e o 409 estão documentados.
- **Testes:** o e2e usa só a interface HTTP e o banco, sem acoplar à implementação. Cobre `ACTIVE` e `CANCELED` vigentes, período vencido, pendente no prazo, pendente vencido (+25h), `REFUSED`/`EXPIRED`/`PAID` e a corrida de dois POST.

## Sugestões (não bloqueiam)
- Quando as 3 tentativas se esgotam, o `P2034` sobe cru. Não há tradução para ele em `apps/api/src/common/http-exception.filter.ts`, então o cliente recebe 500 genérico. Para um duplo clique isso é raro, porque a segunda tentativa já enxerga o pedido. Um 409 ou 503 em português seria mais honesto, mas não está no plano.
- O repository chama `isPremium`, ou seja, parte da regra de negócio roda dentro dele. §2.1 diz que a regra mora no service. Aqui é consequência de a leitura ter de ficar dentro da transação `Serializable`, e o plano aprovou isso. Vale um comentário curto dizendo por que essa regra fica no repository.
- O `for (let attempt = 1; ; attempt++)` sem condição fica mais legível como `for (attempt = 1; attempt <= MAX_ATTEMPTS; …)` com o `throw` no fim. O comentário "Tentativas extras" sobre `MAX_ATTEMPTS = 3` também confunde, porque 3 é o total de tentativas e não as extras.

## Observações fora do escopo deste diff
- O `limpar()` com `deleteMany` global nos e2e continua acoplado à execução em série. Já está registrado como candidato a Issue de manutenção.
- A queda intermitente de worker na suíte e2e completa já está registrada em `tarefa-02-decisoes-r2.md`. Este diff não a agrava de forma visível.

Arquivos revisados:
- `c:\Users\Usuário\pyla\apps\api\src\subscriptions\subscriptions.repository.ts`
- `c:\Users\Usuário\pyla\apps\api\src\subscriptions\subscriptions.service.ts`
- `c:\Users\Usuário\pyla\apps\api\src\subscriptions\subscriptions.controller.ts`
- `c:\Users\Usuário\pyla\apps\api\prisma\schema.prisma`
- `c:\Users\Usuário\pyla\apps\api\prisma\migrations\20261129194132_add_subscription_order_user_status_index\migration.sql`
- `c:\Users\Usuário\pyla\apps\api\test\subscription-orders-rn17.e2e-spec.ts`
