# Parecer de Código — Tarefa 5

**Veredito:** APROVADO

## Apontamentos (bloqueiam)
Nenhum.

## Sugestões (não bloqueiam)
- **A precisão de 2 casas é definida em dois caminhos** (`/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/unitCost.ts:63` e `/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/formatCost.ts:11`). `looksEqual` usa `formatMoney` direto, enquanto a tela usa `formatCost(..., 2)`, que hoje delega para `formatMoney`. Usar `formatCost(costsCents[i], 2)` no cálculo garante que "o que se confunde na tela" continue valendo se o formato de 2 casas de `formatCost` mudar.
- **`looksEqual` é calculado de forma extensa** (`unitCost.ts:59-65`). O laço `some` aninhado compara cada par duas vezes e cada item consigo mesmo. Com no máximo 10 produtos não há custo perceptível, e a leitura é aceitável.
- **O teste de tela do empate só cobre dois produtos** (`/home/felipe/topicos-especiais/pyla/apps/web/src/features/compare/pages/CompareUnitCostPage.test.tsx:206`). O caso de vários produtos com empate parcial está coberto no teste unitário. Quando a tarefa 6 permitir adicionar produtos, vale ver o destaque parcial também na tela.

## Verificações
- `npm test` em `apps/web`: 22 arquivos e 351 testes passaram.
- `npm run lint` (oxlint): sem avisos.
- Camadas: não há `fetch`, acesso a API nem import entre features. A conta continua no módulo puro e a formatação em `shared/format` e na própria feature.
- Estilo: a caixa de empate usa só classes de token (`bg-sucesso-fundo`, `p-sm`, `text-texto`).
- Duplicação: não encontrei outro formatador de 4 casas em `apps/web/src`.
- Testes: afirmam o texto visível e o retorno público de `compareUnitCost`, sem depender de detalhe interno.
- Nenhum arquivo foi alterado por mim.

## Observações fora do escopo deste diff
- `Intl.NumberFormat` para BRL com 2 casas é recriado em `apps/web/src/features/plans/components/PlanList.tsx:3` e `apps/web/src/features/subscription/components/PlanCard.tsx:11`, apesar de existir `formatMoney` em `apps/web/src/shared/format/format.ts`. É candidata a Issue de manutenção.
- Para o revisor de conformidade ou o usuário, como caso-limite e não como defeito de código: custos que diferem a partir da 5ª casa continuam iguais na tela mesmo com 4 casas, com só um marcado "Mais barato". O CA10 pede 4 casas, e é isso que o código faz.
