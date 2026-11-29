# Parecer de Código — Tarefa 2 (rodada 2)

**Veredito:** APROVADO

Verifiquei a correção do apontamento bloqueante da r1 e ela está correta e completa.

- **Camadas respeitadas (§2.1).** `SubscriptionsService` chama só `PlansService.findActiveById`. Esse método é exportado por `PlansModule` (`apps/api/src/plans/plans.module.ts`). `SubscriptionsRepository` agora só escreve `subscriptionOrder`. Não há mais leitura de `Plan` fora do módulo `plans`.
- **Regra "plano ativo" em um só lugar.** Ela vive em `PlansRepository.findActiveById`, que filtra por `id` e `active: true`. `PlansService.findActiveById` lança 404 com `PLAN_NOT_FOUND_MESSAGE`, a mesma constante que o módulo já usa. A mensagem é em português, e o filtro global converte para o formato de erro padrão.
- **Preço congelado.** `priceCents` é copiado do plano no momento da criação e `expiresAt` sai do `Clock` mais 24h. Isso está de acordo com o plano da tarefa.
- **Controller, DTOs e módulo.**
  - O controller não toca o Prisma nem tem regra de negócio.
  - O `planId` vem validado por DTO, e `userId` vem do token, nunca do cliente.
  - A resposta mapeia só os campos públicos e deixa `userId` de fora.
  - O DTO de resposta já tem `@ApiProperty` em todos os campos e usa o enum do Prisma, o que fecha as sugestões 2 e 3 aceitas na r1.
- **Teste unitário novo.** `plans.service.spec.ts` cobre o plano ativo e o 404. Ele testa o comportamento do service, não detalhe de implementação.
- **Execução.** `npm test -w apps/api` passou (6 arquivos, 25 testes). `npm run lint -w apps/api` rodou sem nenhum aviso. Não rodei o e2e, como pedido.

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- Nenhuma nova. Não reaponto as sugestões recusadas na r1 (5 a 9).

## Observações fora do escopo deste diff
- O `Clock` é declarado como provider em `PurchasesModule` e em `SubscriptionsModule`. Já está registrado na r1 como candidato a Issue de manutenção, caso apareça um terceiro uso.
- O `limpar()` dos e2e apaga tabelas inteiras e depende de execução em série. Também já está registrado como candidato a Issue de manutenção.
