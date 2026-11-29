# Decisões — Tarefa 10, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante.

Verificações do orquestrador:
- **Testes que já passavam no RED.** O implementador avisou que 2 dos 10 testes novos já passavam antes do código (o do Brick iniciado com `VITE_MP_PUBLIC_KEY` e o da ausência do nome do Access Token em `apps/web/src`), porque a Tarefa 9 já os satisfazia. O orquestrador fez **mutação** nos dois: (1) um arquivo do front com o nome do Access Token → o teste falhou; (2) o `CardForm` iniciando o Brick com outro valor → o teste falhou. Os arquivos foram restaurados sem diferença. São travas de regressão válidas.
- **Colisão de execuções.** Para não repetir a falha falsa vista na Tarefa 9, só o revisor de conformidade rodou o Vitest; o de código rodou lint e build.

As linhas abaixo são as **sugestões** do revisor de código. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo o pedido do usuário. O usuário pode reverter qualquer uma.

| # | Sugestão | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | A constante de classes `button` está duplicada em `SubscriptionPage.tsx` e `PaymentNotice.tsx` | código | recusado | São dois usos, e o próprio revisor classificou como tolerável. Um componente `Button` compartilhado pede um terceiro uso e mexe no estilo das outras telas |
| 2 | `PaymentResult.orderStatus` tipado como `string`; um union faria o compilador apontar um status novo | código | recusado | O contrato do back só devolve `PENDING` e `REFUSED` neste fluxo. Qualquer outro valor cair em "Processando pagamento" é a escolha segura, já documentada pelo implementador |
| 3 | Se o `createOrder` de "Tentar de novo" voltar 409 (assinatura já ativa), a tela mostra o aviso de recusa e o `ActiveNotice` ao mesmo tempo | código | recusado nesta Issue | Caso raro: exige que uma assinatura fique ativa entre a recusa e o novo clique, o que só acontece por pagamento aprovado confirmado pelo webhook (#8). Sem efeito financeiro, só uma mensagem redundante. Fica registrado como refinamento da tela para quando a #8 existir |
| 4 | Os testes usam índices fixos em `mock.calls` (`calls[2]`, `calls[3]`, `calls[4]`) | código | recusado | Frágil se alguém inserir uma chamada antes, mas hoje correto e determinístico. Não compensa uma rodada 2 |
