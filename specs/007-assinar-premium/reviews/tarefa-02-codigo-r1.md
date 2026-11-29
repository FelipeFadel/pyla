# Parecer de Código — Tarefa 2

**Veredito:** APONTAMENTOS

Rodei `npm test -w apps/api`: 5 arquivos e 23 testes passaram. `npm run lint -w apps/api` rodou sem erros. Não rodei o e2e, como você pediu. Li o e2e novo.

## Apontamentos (bloqueiam)
1. **O módulo `subscriptions` lê a tabela `Plan` pelo próprio repository, contornando o módulo `plans`.** `apps/api/src/subscriptions/subscriptions.repository.ts:9` faz `this.prisma.plan.findFirst({ where: { id, active: true } })`. O `PlansModule` (`apps/api/src/plans/plans.module.ts`) não exporta nada. O `PlansService` só tem `findAll` e `findAvailable`, sem busca por id.
   Regra violada: architecture.md §2.1, Camadas: "Um módulo de domínio só usa outro pelo service que esse outro exporta, nunca pelo repository nem por arquivo interno". A mesma seção diz que o repository de um módulo só acessa os dados daquele domínio.
   Prejuízo concreto: a regra "plano ativo" (`active: true`) agora existe em dois módulos. Se o critério de plano contratável mudar, por exemplo com data de vigência, o `plans` muda e o `subscriptions` continua com a regra antiga. Isso é um erro de cobrança silencioso.
   Correção esperada, sem eu aplicá-la: o `PlansService` exporta um método como `findActiveById`, o `PlansModule` o exporta, e o `SubscriptionsModule` importa o `PlansModule`. O `SubscriptionsService` chama esse método.
   Se o plano aprovado (`plan.md`) decidiu manter a leitura direta, a decisão precisa estar registrada. Procurei no `plan.md` por `PlansService`, `PlansModule` e `findActivePlan` e não achei nada que a autorize. Se for deliberado, o usuário recusa o apontamento com justificativa na triagem.

## Sugestões (não bloqueiam)
- `apps/api/src/subscriptions/dto/subscription-order-response.dto.ts`: só `status` tem `@ApiProperty`. `id`, `planId`, `priceCents`, `expiresAt` e `createdAt` ficam sem decorator. Os DTOs de resposta de `plans` e `purchases` podem seguir outro padrão. Se o plugin do swagger do Nest não estiver ativo, o contrato vivo (§2.2) sai incompleto. Confira o padrão dos DTOs de resposta existentes e alinhe.
- `status: string` no DTO de resposta podia usar o enum do Prisma ou uma união literal. O `@ApiProperty` já lista os valores à mão, e eles podem divergir do schema.
- `@IsUUID('all', …)`: confira se o DTO de `plans` (`plan-id-param.dto.ts`) usa a mesma versão de UUID. Um id não-UUID só vira 400 se a validação coincidir com a do resto do repo.
- No e2e, `limpar()` apaga `plan`, `user` e as demais tabelas inteiras. O e2e de planos provavelmente faz o mesmo, mas ele só é seguro porque os arquivos rodam em série contra o mesmo banco. Isso é frágil para quando alguém ligar paralelismo. É um padrão herdado do repo, não deste diff.
- O teste de "campo extra: 400" e o de "planId ausente" estão juntos num `it` só. Se o primeiro `expect` falhar, o segundo não roda. Separar os dois dá diagnóstico mais claro.
- O teste "sem sessão: 401" envia `{}` como corpo. Isso é inofensivo, porque o guard barra antes da validação. Mesmo assim, enviar um corpo válido deixa claro que o 401 vem da sessão e não do DTO.
- O mapeamento manual order → resposta no service (campo por campo) é verboso. É aceitável por esconder `userId`, que deve ficar fora da resposta. Vale um comentário curto dizendo isso.

## Qualidade do e2e
O e2e é bom. Usa relógio fixo via `overrideProvider(Clock)`, então o `expiresAt` é determinístico. Cobre o caso feliz (201, `PENDING`, preço e prazo), a imutabilidade do preço (muda o plano e relê o pedido no banco), plano inativo (404 e nenhum pedido criado), plano inexistente (404), validação (400) e 401. Ele testa o comportamento observável (HTTP e banco), não detalhes de implementação.

## Observações fora do escopo deste diff
- `Clock` é declarado como provider em cada módulo (`purchases.module.ts` e agora `subscriptions.module.ts`). Funciona e segue o padrão existente. Vale uma Issue de manutenção para um `ClockModule` compartilhado se aparecer um terceiro uso.
