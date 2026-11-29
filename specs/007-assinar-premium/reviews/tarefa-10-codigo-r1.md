# Parecer de Código — Tarefa 10

**Veredito:** APROVADO

Rodei `npm run lint -w apps/web` (limpo) e `npm run build -w apps/web` (`tsc -b` e `vite build` passam). Não rodei o Vitest, como pedido. Li o teste, mas não o executei.

## Apontamentos (bloqueiam)
Nenhum.

Conferi os pontos de atenção do despacho, e todos estão corretos.

- **Estrutura e HTTP:**
  - A estrutura por feature está respeitada (`api/`, `components/`, `pages/`).
  - `payOrder` usa o `request` compartilhado, sem `fetch` solto.
  - Os tipos são escritos na camada `features/*/api`, como o `architecture.md` pede.
- **Corpo do pagamento:**
  - O corpo nunca leva valor: o `transaction_amount` do Brick é descartado na desestruturação.
  - O mapeamento `payment_method_id → paymentMethodId` e `issuer_id → issuerId` (como string, omitido quando vazio) está certo.
- **Tipos:**
  - Não há `any`. `CardForm` usa `ComponentProps<typeof CardPayment>['onSubmit']`, e o build confirma que `handleCardSubmit` é compatível.
  - O item 1 de `tarefa-09-decisoes-r1.md` está resolvido. O `vite-env.d.ts` tipa `VITE_MP_PUBLIC_KEY`, e o `.env.example` traz a variável.
- **Promise do `onSubmit`:**
  - Ela rejeita só no `catch`, via `throw failure`, e resolve no sucesso. É o item 5 aceito.
  - O teste cobre os dois caminhos com `brick.resultado`.
- **Estados da tela:**
  - O resultado fica num único `outcome` (`processing`, `refused` ou `invalid`), que substitui o formulário. Não há "Processando" e formulário ao mesmo tempo.
  - "Tentar de novo" cria um pedido novo. Quando o `createOrder` dá certo, `order`, `outcome` e `submitError` são trocados no mesmo batch, então o pedido antigo não é reaproveitado.
  - O 409 e o 404 levam a "Começar de novo". O 502 e a falha de rede mantêm o formulário e mostram o erro.
- **Acessibilidade e estilo:**
  - Os avisos de erro usam `role="alert"` e o "Processando" usa `role="status"`. Os botões têm nome acessível.
  - Todas as classes vêm dos tokens (`perigo-fundo`, `sucesso-fundo`, `desabilitado` e os demais existem no CSS).
- **Segredos:** só a Public Key aparece no código.
- **Teste (g):**
  - Ele não se auto-reprova, porque o segredo é montado por concatenação e o próprio arquivo é excluído do filtro.
  - A guarda `candidatos.length > 10` evita um glob vazio passar em falso.
- **Testes em geral:** não usam rede real (o fetch é stubado). Verificam comportamento: corpo enviado, estados da tela e inicialização do Brick com a chave.

## Sugestões (não bloqueiam)
- **Duplicação de classes:** a constante `button` agora existe igual em `SubscriptionPage.tsx` e em `PaymentNotice.tsx`. Um terceiro uso pede extrair para um componente `Button` compartilhado. Dois ainda é tolerável.
- **`orderStatus` como `string`:** `PaymentResult` tipa o campo como `string`, e qualquer valor diferente de `'REFUSED'` cai em "Processando". Um union (`'PENDING' | 'REFUSED' | ...`) deixaria o compilador apontar um status novo.
- **409 em "Tentar de novo":** se o `createOrder` do "Tentar de novo" voltar 409 (assinatura já ativa), a tela mostra ao mesmo tempo o aviso de recusa e o `ActiveNotice`. É um caso raro, mas um `setOutcome(undefined)` nesse ramo evitaria a contradição.
- **Acoplamento ao `mock.calls`:** os testes usam índices fixos (`calls[2]`, `calls[3]`, `calls[4]`). Isso quebra se alguém inserir uma chamada antes. Um helper que busca a chamada pela URL seria mais robusto.

## Observações fora do escopo deste diff
- Nenhuma.
