# Parecer de Código — Tarefa 5

**Veredito:** APROVADO

`npm test -w apps/api` passou (37 de 37) e `npm run lint -w apps/api` terminou sem erros. Não rodei o e2e, como pedido.

## Apontamentos (bloqueiam)
Nenhum. Conferi os pontos de atenção contra o diff e contra a §2.1 do `architecture.md`:
- **Camadas:** o controller só recebe `req.user.id`, o `:id` e o DTO, e delega ao service. O service não importa Prisma e fala com o gateway só pela porta abstrata `PaymentGateway`. O único acesso ao `PrismaService` está no repository.
- **RN21:** `findOrderByIdAndUser` usa `findFirst({ where: { id, userId } })`. Pedido de outro usuário vira 404 "Pedido não encontrado.", em português. O `userId` vem do token e nunca do corpo.
- **DTO de entrada:** `PayOrderDto` não tem campo de valor. `payer` e `payer.identification` usam `@ValidateNested` com `@Type`, e `amount` cai em `forbidNonWhitelisted`. O parâmetro de rota também tem DTO (`OrderIdParamDto`), como a §2.1 manda. As mensagens de validação estão em português.
- **Valor e idempotência:** o valor enviado ao gateway e o gravado em `Payment` são ambos `order.priceCents`. A chave de idempotência é `${order.id}:${attempt}`.
- **Escopo e documentação:** nenhuma `Subscription` é criada, e o pedido continua `PENDING`. O Swagger tem `@ApiCookieAuth`, as respostas 201, 400, 401, 404 e 500, e o envelope `PayOrderEnvelopeDto` com enum e tipos.
- **Decisão aceita na T4 (#4):** `paymentMethodId`, `issuerId`, `payer` e `description` são repassados ao gateway, e o e2e confere isso com `toHaveBeenCalledWith`.

## Sugestões (não bloqueiam)
- **Corrida na chave de idempotência.** `countPaymentsByOrder` seguido de `createPayment` (`apps/api/src/subscriptions/subscriptions.service.ts`, `payOrder`) não é atômico. Dois cliques simultâneos calculam o mesmo `attempt` e a mesma chave. O gateway devolve o mesmo pagamento nas duas, e a segunda gravação pode bater em unicidade de `gatewayPaymentId`, se existir no schema. Isso vira 500 no segundo clique. O efeito é benigno, mas vale tratar quando a T7 (guardas 409) vier.
- **Falha ao gravar depois da cobrança.** Se `createPayment` falhar depois de `createCardPayment` ter sucesso, o cartão foi cobrado e o `Payment` não ficou registrado. Nesse caso o webhook da #8 teria de reconciliar o pagamento. Registre essa premissa no plano da #8.

## Observações fora do escopo deste diff
- O e2e limpa tabelas inteiras com `deleteMany` e depende de execução em série. Isso já está registrado como candidato a Issue de manutenção nas decisões das T1 e T2, e o diff apenas repete o padrão.
- O `PaymentGateway` real (adaptador do Mercado Pago, T4) só é exercitado aqui pelo gateway falso. Garanta no fechamento que o provider real está ligado no `SubscriptionsModule`.
