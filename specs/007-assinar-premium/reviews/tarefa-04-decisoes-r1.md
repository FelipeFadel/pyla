# Decisões — Tarefa 4, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante.

As linhas abaixo são as **sugestões** do revisor de código e as observações dos dois pareceres. Elas não entram na triagem do fluxo. As decisões foram tomadas pelo agente, seguindo o pedido do usuário ("siga as suas próprias recomendações e deixe anotado o que foi aceito e o que foi recusado"). O usuário pode reverter qualquer uma.

| # | Sugestão ou observação | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Teste de conversão só cobre 1990 → 19.9; parametrizar com 1 → 0.01 e 3333 → 33.33 | código | recusado | A fórmula é `amountCents / 100`, uma divisão de inteiros exatos, e o próprio revisor confirmou que não acumula erro de ponto flutuante. O caso 1990 já prova o mapeamento. Uma rodada 2 inteira não compensa o ganho |
| 2 | Qualquer 4xx do Mercado Pago vira `GatewayUnavailableError` (502), inclusive token de cartão inválido; confirmar com a spec se um 400 deve ser tratado diferente | código | recusado, sem mudança | A decisão já está na spec: o CA9 manda responder 502 para "erro inesperado" do gateway, e a tela permite tentar de novo. Recusa de cartão volta 2xx com `rejected` e não cai aqui (CA4). Distinguir 4xx de token vencido é refinamento fora da spec |
| 3 | O teste de timeout simula só a rejeição, sem verificar o `AbortSignal` | código | recusado | O primeiro teste já confere que a requisição leva um `AbortSignal`, que é o essencial. O próprio revisor classificou como observação |
| 4 | A Tarefa 5 deve confirmar que fornece `paymentMethodId`, `issuerId`, `payer` e `description` ao gateway | conformidade | aceito | Entra no prompt da Tarefa 5: o DTO de pagamento recebe esses campos do Card Payment Brick e o service os repassa |
| 5 | `MP_WEBHOOK_SECRET` está na §2.1, mas não em `validateEnv`, no `.env.example` nem no CI | código (fora do escopo) | aceito, adiado | Decisão do plano: entra com a #8 (webhook), junto com a rota que o usa. Fica registrado para a spec da #8 |
