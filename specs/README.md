# Índice de specs

| Issue | Spec | Estado | Observação |
| --- | --- | --- | --- |
| #2 | [002-criar-conta-e-autenticar](002-criar-conta-e-autenticar/spec.md) | implementada | US01 |
| #3 | [003-registrar-compra](003-registrar-compra/spec.md) | implementada | US02 — núcleo da compra, só API (a US02 segue `Ready` no PRD até rascunho, base coletiva e localização) |
| #30 | [030-gerenciar-planos](030-gerenciar-planos/spec.md) | implementada | US15 |
| #7 | [007-assinar-premium](007-assinar-premium/spec.md) | implementada | US06 parte 1 — pedido e pagamento com cartão, só API e tela (a US06 segue `Ready` no PRD: faltam o prazo de 24h com cancelar e expirar (#37) e a renovação (#38); a ativação do premium veio com a #8) |
| #8 | [008-confirmacao-pagamento-webhook](008-confirmacao-pagamento-webhook/spec.md) | implementada | US07 — webhook com assinatura verificada, ativação do premium e tela de confirmação (a US07 segue `Ready` no PRD: falta a reconciliação ativa) |
| #44 | [044-tela-registrar-compra](044-tela-registrar-compra/spec.md) | rascunho | US02 parte 2 — telas web de registrar, listar e detalhar compra, só com a API atual |
| #5 | [005-custo-por-unidade](005-custo-por-unidade/spec.md) | implementada | US04 — calculadora avulsa de custo por unidade, só tela |
| #4 | [004-resumo-do-mes](004-resumo-do-mes/spec.md) | implementada | US03 — resumo do mês por categoria e por loja: API e tela `/resumo`, mês corrente gratuito e meses anteriores premium |

Estados: `rascunho` · `aprovada` · `implementada` · `bloqueada`
