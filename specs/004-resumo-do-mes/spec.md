---
issue: 4
status: rascunho # rascunho | aprovada
---

# US03 — Ver o resumo do mês por categoria e por loja

## O problema

No fim do mês o usuário não sabe para onde o dinheiro foi. As compras estão
registradas uma a uma, e para saber quanto gastou em carne, em limpeza ou num
mercado específico ele teria que montar uma planilha e somar tudo à mão. Muita
gente desiste e continua sem saber.

## A história

**Como** usuário autenticado, **eu quero** ver, para o mês corrente, quanto gastei em
cada categoria e em cada loja, **para que** eu saiba para onde o dinheiro foi sem
montar planilha nem somar nada.

## Critérios de aceite

- [ ] **CA1 — Dado** um usuário com compras confirmadas no mês corrente, **quando** ele abre `/resumo`, **então** vê o total gasto no mês e, em duas listas, a quebra por categoria e por loja, cada linha com seu subtotal.
- [ ] **CA2 — Dado** compras do mês com desconto de caixa, **quando** o resumo é montado, **então** cada lista (categoria e loja) tem uma linha própria "Desconto de caixa" com valor negativo, e a soma dos subtotais mais essa linha é igual ao total do mês. O subtotal de cada linha é a soma dos itens, cada item pelo seu preço com desconto (RN08), sem ratear o desconto de caixa entre os itens.
- [ ] **CA3 — Dado** compras em rascunho do usuário e compras de outros usuários no mesmo mês, **quando** o resumo é montado, **então** nenhuma delas entra em total, categoria, loja ou desconto de caixa (RN07).
- [ ] **CA4 — Dado** um usuário sem nenhuma compra confirmada no mês exibido, **quando** ele abre o resumo, **então** vê o estado vazio "nenhuma compra registrada neste mês", sem tela em branco, sem erro e sem listas.
- [ ] **CA5 — Dado** um usuário gratuito, **quando** ele tenta ver um mês anterior ao corrente (seta ‹ na tela ou pedido direto à API), **então** o acesso é bloqueado com um convite para assinar o premium, e nenhum dado daquele mês é mostrado nem devolvido.
- [ ] **CA6 — Dado** um usuário premium, **quando** ele volta para um mês anterior com as setas, **então** vê o resumo daquele mês no mesmo formato (total, categoria, loja, desconto de caixa).
- [ ] **CA7 — Dado** compras do mês sem loja informada, **quando** o resumo por loja é montado, **então** elas aparecem somadas numa única linha "Sem loja informada" (RN09).
- [ ] **CA8 — Dado** um item cujo produto pertence a uma categoria personalizada que deixou de estar disponível (premium expirado ou categoria excluída), **quando** o resumo é montado, **então** o gasto do item continua contado sob o nome daquela categoria (RN13).
- [ ] **CA9 — Dado** um mês com várias categorias e várias lojas, **quando** as listas são exibidas, **então** cada lista vem em ordem da data da compra mais recente do mês para a mais antiga (a categoria ou loja da compra mais recente primeiro; empate pela ordem alfabética do nome), e a linha "Desconto de caixa" fica sempre por último.
- [ ] **CA10 — Dado** uma compra de 31 de agosto e outra de 1º de setembro, **quando** o usuário vê agosto e depois setembro, **então** cada compra aparece só no mês da sua data, que é a data informada na compra, no calendário do fuso de Brasília (America/Sao_Paulo), mesmo quando o servidor está em UTC.
- [ ] **CA11 — Dado** o mês corrente na tela, **quando** o usuário olha as setas, **então** a seta › está desabilitada, e um pedido direto à API por um mês futuro é recusado com mensagem de erro.
- [ ] **CA12 — Dado** um visitante sem sessão, ou com sessão expirada, **quando** ele acessa `/resumo`, **então** é levado ao login.
- [ ] **CA13 — Dado** que o carregamento do resumo falha (rede caiu ou erro do servidor), **quando** a tela recebe o erro, **então** mostra uma mensagem clara com a opção de tentar de novo, e nenhum total ou lista parcial é exibido.

## Fora de escopo

- Evolução do gasto ao longo do tempo (US08) e comparação de custo médio entre lojas (US09).
- Exportar o resumo (US10).
- Gráficos, filtros por período livre, busca e detalhe de cada compra dentro do resumo.
- Criar, editar ou excluir categorias personalizadas: a história só garante que o resumo respeita as que já existirem (CA8).
- Corrigir ou excluir compra (US14): o resumo só reflete o que estiver confirmado.
- Meses futuros.
- Protótipo no Stitch: a tela segue `docs/design-tokens.md` e o rascunho de `docs/prototipo/telas/resumo.html`.

## Abandono no meio

O resumo é uma leitura: não grava nada, então fechar a aba ou recarregar a
página no meio não perde dado nenhum, e ao voltar o usuário reencontra o mês
corrente. Os pontos que podem falhar no meio são três: a rede ou o servidor
caem ao carregar (CA13), a sessão expira enquanto a tela está aberta (CA12, a
próxima leitura leva ao login) e o premium expira com a tela aberta num mês
anterior (CA5, a próxima leitura de mês anterior é bloqueada com o convite).
Não há jornada desta história em `docs/user-flows.md`.

## Assume que

Nenhuma premissa.

## Dúvidas em aberto

| #   | Dúvida | Quem responde |
| --- | ------ | ------------- |
