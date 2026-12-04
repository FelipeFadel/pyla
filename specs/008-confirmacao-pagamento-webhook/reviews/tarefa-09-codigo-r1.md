# Parecer de Código — Tarefa 9

**Veredito:** APROVADO

Rodei só o lint e o build do web, como pedido. O lint passou sem avisos e o build terminou ("built in 336ms"). Não rodei nenhum teste.

## Apontamentos (bloqueiam)
Nenhum.

Os pontos que você pediu para olhar:

- **Vazamento de intervalo:** o `setInterval` fica no `useEffect` com dependência `[orderId]`. O cleanup faz `active=false` e `clearInterval`, então a troca de pedido e o desmonte limpam o timer. O fim por PAID/REFUSED chama `clearInterval` antes de `settled.current(status)`. O 401 também chama `clearInterval`, então não deixa o intervalo vivo. O teste do 401 confirma que o fetch não se repete (4 chamadas depois de 9 s).
- **Corridas:** uma resposta que chega depois do desmonte ou da troca de pedido bate em `if (!active …) return`. O `active` é por execução do efeito, então um pedido novo não herda a resposta do anterior.
- **`onSettled` uma vez:** na página, o primeiro `setOutcome` troca `PaymentProcessing` por outro componente. Isso desmonta o hook e marca `active=false`, o que na prática impede um segundo disparo. Veja a primeira sugestão.
- **Dependências de efeito:** o callback fica num ref atualizado por um efeito sem array de dependências. Isso evita reiniciar o timer a cada render, porque `onSettled` chega como função inline. Está correto.
- **Contrato do GET:** `getOrder` usa `request<SubscriptionOrder>`, que desembrulha `{ data }`. O formato bate com `SubscriptionOrderDto` (`id`, `planId`, `priceCents`, `status`, `expiresAt`, `createdAt`).
- **Camadas:** o `fetch` continua só no `shared/http`. O hook e o `getOrder` ficam em `features/subscription/api`. O componente chama o hook de `api/` da mesma feature, o que a regra permite.
- **Tokens:** só há classes de token e nenhum valor literal.

## Sugestões (não bloqueiam)
- **Requisições sobrepostas:** o callback do `setInterval` é assíncrono. Se uma consulta demorar mais de 3 s, a próxima sai por cima. Se as duas voltarem finais, `settled.current` poderia rodar duas vezes dentro do hook. Hoje a desmontagem da tela protege (`useOrderStatus.ts:19-26`). Um flag `settledOnce`, ou trocar por `setTimeout` encadeado, tornaria o "uma vez" uma garantia do hook e não da página.
- **EXPIRED sem destino:** o hook para em qualquer status diferente de PENDING e avisa `onSettled('EXPIRED')`. A página só trata PAID e REFUSED (`SubscriptionPage.tsx:82-85`). Se o pedido chegar a EXPIRED, a tela fica em "Estamos confirmando seu pagamento" para sempre e sem consultar mais. Expiração está fora da #8 (é da #37), então hoje não acontece, mas vale um ramo para isso quando a #37 entrar.
- **Erro engolido:** o `catch` ignora de propósito erro de rede e 5xx, que o plano e o teste cobrem. Um 404 ou 403 persistente também faz o polling tentar para sempre. Um limite de tentativas ou uma mensagem de "demorando mais que o normal" ajudaria depois.
- **Contrato dos hooks do `architecture.md` (§4):** os hooks `useX` deveriam expor `data`, `loading`, `error` e `refetch`. Este é um hook de polling com callback e foge disso. Aceitável pelo caso de uso, mas vale registrar a exceção.
- **Acessibilidade:** `PaymentProcessing` e `ActiveNotice` usam `role="status"`, mas aparecem montados já com conteúdo, no lugar da região anterior. Leitores de tela podem não anunciar a troca para "Premium ativo". Manter uma região `aria-live` estável e só trocar o texto dentro dela anunciaria de forma mais confiável. Também não há gestão de foco nessa transição.
- **Ruído no diff:** o texto de `PaymentProcessing.tsx` foi só reformatado (quebra de linha), sem mudar o conteúdo.

## Observações fora do escopo deste diff
- Nada para abrir como Issue de manutenção além da questão do EXPIRED, que já é da #37.

Arquivos revisados (todos em `c:\Users\Usuário\pyla\apps\web\src\features\subscription\`):
- `api\useOrderStatus.ts`
- `api\subscriptionApi.ts`
- `components\PaymentProcessing.tsx`
- `components\ActiveNotice.tsx`
- `pages\SubscriptionPage.tsx`
- `pages\SubscriptionPayment.test.tsx`
