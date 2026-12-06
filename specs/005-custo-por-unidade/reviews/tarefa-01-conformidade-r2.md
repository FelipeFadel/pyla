# Parecer de Conformidade — Tarefa 1

**Veredito:** APROVADO

## Critérios verificados
Caminhos relativos a `/home/felipe/topicos-especiais/pyla/apps/web/src/`.

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1: o link da página inicial leva a `/comparar`, com dois produtos em branco (nome opcional, preço, tamanho, unidade g/kg/mL/L/unidade), sem exigir compra ou produto registrado | atendido | `features/auth/pages/HomePage.tsx:42-44`; `app/routes.tsx:47-52`; `features/compare/pages/CompareUnitCostPage.tsx`; testes em `app/routes.test.tsx` ("o link da página inicial leva à comparação...") e `features/compare/pages/CompareUnitCostPage.test.tsx` ("mostra dois produtos em branco", "oferece as unidades...") |
| CA12: visitante sem sessão em `/comparar` é levado ao login | atendido | `app/routes.tsx:47` (filha de `RequireSession`); `app/routes.test.tsx`, "leva ao login quem não tem sessão" |
| CA13: ao sair ou recarregar e voltar, a tela está em branco | atendido (o teste simula sair e voltar remontando o componente; o estado fica só em `useState`) | `features/compare/pages/CompareUnitCostPage.tsx`; `features/compare/pages/CompareUnitCostPage.test.tsx`, "volta em branco quando a tela é montada de novo" |
| CA2 a CA11 | fora desta tarefa | tarefas 2 a 6 do plano |

O apontamento aceito na rodada 1 foi corrigido. Os valores internos de unidade agora são `KG/G/L/ML/UNIT`, como no glossário (`docs/architecture.md` §5.1). A tela continua mostrando g, kg, mL, L e unidade, e o teste confere os rótulos e os valores.

Não encontrei comportamento além do pedido. O abandono descrito na spec (descartar sem aviso e sem guardar no navegador) está respeitado.

Testes (`npm test` em `/home/felipe/topicos-especiais/pyla/apps/web`):
- A primeira execução teve 302 testes aprovados e 1 falha, em `features/subscription/pages/SubscriptionPage.test.tsx:63`. A tela ainda mostrava "Carregando…".
- Esse arquivo passou quando rodado junto só com os testes da comparação e das rotas (24 de 24).
- A segunda execução completa passou com 19 arquivos e 303 testes.
- O diff não toca em `features/subscription`. Parece um teste intermitente, mas não investiguei a causa.

## Apontamentos
Nenhum.
