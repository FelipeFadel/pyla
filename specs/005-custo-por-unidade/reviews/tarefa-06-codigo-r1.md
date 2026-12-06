# Parecer de Código — Tarefa 6

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

O diff fica em `apps/web/src/features/compare/pages/`, sem `fetch` nem import de `api/` de outra feature. O estado de UI está em `useState`, não há cor ou espaçamento literal, e os testes consultam por papel e rótulo.

## Sugestões (não bloqueiam)
- **Variante do botão "Remover"** (`/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/pages/CompareUnitCostPage.tsx:137-144`). Ele usa `bg-perigo-fundo text-perigo`, mas `docs/design-tokens.md` ("Estados de botão") diz que o destrutivo usa fundo `perigo` com texto branco, e reserva `perigo-fundo` para caixa de erro e hover. Não bloqueio porque o diff repete o "Remover" de `apps/web/src/features/purchases/components/DraftItemList.tsx:67-74`. Seguir o documento só aqui criaria duas aparências para a mesma ação. Vale o usuário decidir na triagem.
- **Foco depois de remover ou adicionar** (mesmo arquivo, linhas 135-158). Ao remover, o botão clicado sai da tela. O mesmo acontece com "Adicionar produto" ao chegar a 10. Em ambos os casos o foco deve cair no `body` (inferido do código, não testado em navegador), e quem usa teclado perde a posição. Uma opção é levar o foco ao produto vizinho ou ao recém-criado, como `PlansAdminPage.tsx` já faz com os botões dos planos.
- **Tipo de `emptyProduct`** (linhas 31-33). Anotar o retorno como `ProductFields & { id: number }` dispensa o `'G' as Unit` e mantém o objeto conferido contra a interface, como o antigo `EMPTY_PRODUCT: ProductFields` era.

## Observações fora do escopo deste diff
- **Botão destrutivo divergente do documento:** `DraftItemList.tsx` tem a mesma diferença descrita acima. É candidata a Issue de manutenção, para alinhar o código ou o documento.
- **Teste instável:** `apps/web/src/features/subscription/pages/SubscriptionPage.test.tsx` (por volta da linha 63) falhou uma vez na suíte completa e passou ao ser rodado de novo, junto só dos testes de `compare`. Como o diff não toca essa feature, parece instabilidade sob carga, mas não confirmei a causa.

## Testes e lint
- `npm test`: 355 de 356 passaram. A única falha foi a de `SubscriptionPage` citada acima.
- Nova execução de `SubscriptionPage.test.tsx` e `src/features/compare`: 61 de 61 passaram.
- `npm run lint` (oxlint): nenhum aviso.

Não alterei nenhum arquivo. O parecer ainda precisa ser gravado pelo fluxo em `/home/felipe/topicos-especiais/pyla/specs/005-custo-por-unidade/reviews/tarefa-06-codigo-r1.md`.
