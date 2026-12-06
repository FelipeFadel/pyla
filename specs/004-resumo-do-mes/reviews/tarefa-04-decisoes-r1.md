# Decisões — Tarefa 4, rodada 1

Triagem delegada pelo usuário ao agente orquestrador ("faça suas próprias
correções caso seja extremamente necessário", "continue o fluxo autônomo até
terminar"). As decisões abaixo são do agente.

Conferido pelo orquestrador antes de decidir: o teste "mostra Carregando…
enquanto busca" falha de forma determinística (3 execuções seguidas, 1 falha e
7 passes no arquivo), ao contrário do que o relato do implementador e o parecer
de código registraram.

| # | Apontamento (resumo) | Parecer | Decisão | Justificativa |
| --- | --- | --- | --- | --- |
| 1 | Teste "mostra Carregando… enquanto busca" falha (`SummaryPage.test.tsx:103-109`) | conformidade | aceito | Reproduzido; teste vermelho não prova nada |
| 2 | Tratamento de falha (CA13) antecipado: bloco `role="alert"`, `refetch` e teste de erro 500 | conformidade | recusado | O hook expõe `refetch` por padrão do projeto (`usePurchases`) e a mensagem de erro é o mínimo para a tela não ficar em branco; a tarefa 6 completa com "Tentar de novo". Remover agora só para recolocar depois seria retrabalho |
| 3 | `HomePage.tsx:45` sem espaço entre atributos (`to="/comparar"className=`) | código (sugestão) | aceito | Promovida pelo agente: é ruído de formatação numa linha que a tarefa não devia tocar |

Sugestões do revisor de código não aplicadas (sem efeito no comportamento):
comentário sobre a chave do `li`, ramo duplicado do `<span>` de loja nula,
acoplamento do teste à ordem das chamadas ao fetch (`calls[1]`), e o ramo
`isEmpty` com desconto diferente de zero. O `formatMonthTitle` será movido para
`shared/format` na tarefa 5, quando houver segundo uso.
