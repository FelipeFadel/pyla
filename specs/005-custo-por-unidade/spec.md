---
issue: 5
status: aprovada # rascunho | aprovada
---

# US04 — Comparar custo por unidade entre produtos

## O problema

Na prateleira, o mesmo tipo de produto aparece em embalagens de tamanhos e
preços diferentes (açúcar de 1 kg e de 500 g, cartela de 12 e de 10 ovos). Para
saber qual compensa, o usuário precisa fazer a conta de cabeça, e muitas vezes
escolhe no palpite.

## A história

**Como** usuário autenticado, **eu quero** comparar duas ou mais embalagens de
tamanhos e preços diferentes pelo custo por quilo, litro ou unidade, **para que**
eu saiba na hora qual compensa, sem fazer conta de cabeça.

## Critérios de aceite

- [ ] **CA1 — Dado** um usuário autenticado na página inicial, **quando** ele abre o link da comparação, **então** chega a `/comparar` e vê dois produtos em branco, cada um com nome (opcional), preço, tamanho da embalagem e unidade (g, kg, mL, L ou unidade), sem precisar ter registrado compra ou produto.
- [ ] **CA2 — Dado** açúcar de 1 kg por R$ 5,00 e de 500 g por R$ 3,00, **quando** o usuário termina de preencher os campos, **então** vê R$ 5,00/kg e R$ 6,00/kg, com o de 1 kg destacado como mais barato, sem clicar em botão nenhum.
- [ ] **CA3 — Dado** produtos em mL e L, **quando** são preenchidos, **então** o custo de todos é mostrado por litro.
- [ ] **CA4 — Dado** uma embalagem de 12 ovos e outra de 10, ambas por R$ 12,00, **quando** preenchidas com a unidade "unidade", **então** vê R$ 1,00 e R$ 1,20 por unidade, com a de 12 destacada.
- [ ] **CA5 — Dado** um resultado na tela, **quando** o usuário altera preço, tamanho ou unidade, **então** o resultado se atualiza enquanto ele digita; se algum campo ficar vazio ou inválido, o resultado some.
- [ ] **CA6 — Dado** um produto com preço ou tamanho vazio, zero, negativo ou não numérico, **quando** o usuário sai do campo, **então** vê a mensagem de erro naquele campo e nenhum resultado é mostrado.
- [ ] **CA7 — Dado** um produto na unidade "unidade", **quando** o tamanho não é um número inteiro, **então** o campo é recusado com mensagem e nenhum resultado é mostrado.
- [ ] **CA8 — Dado** produtos de famílias diferentes (massa, volume ou contagem), **quando** todos estão preenchidos, **então** vê uma mensagem clara de que não são comparáveis, e nenhum custo é mostrado.
- [ ] **CA9 — Dado** dois ou mais produtos com o mesmo menor custo exato (R$ 5,00 por 500 g e R$ 10,00 por 1 kg), **quando** comparados, **então** a tela indica empate e destaca todos os empatados.
- [ ] **CA10 — Dado** custos diferentes que pareceriam iguais com 2 casas decimais, **quando** exibidos, **então** aparecem com 4 casas, e a comparação usa sempre o valor exato.
- [ ] **CA11 — Dado** a tela de comparação, **quando** o usuário adiciona ou remove produtos, **então** pode ter de 2 a 10, e o resultado só aparece com todos os da lista preenchidos e válidos.
- [ ] **CA12 — Dado** um visitante sem sessão, **quando** ele acessa `/comparar`, **então** é levado ao login.
- [ ] **CA13 — Dado** uma comparação preenchida, **quando** o usuário sai ou recarrega a página, **então** ao voltar encontra a tela em branco.

## Fora de escopo

- API e banco de dados: o cálculo é feito só na tela, e nada é salvo.
- Desconto por produto.
- Preencher a comparação com produtos ou preços já registrados.
- Guardar a comparação no navegador ou avisar antes de sair.
- Protótipo no Stitch: a tela segue `docs/design-tokens.md`.

## Abandono no meio

A comparação é uma conta feita na hora e não grava nada. Fechar a aba,
recarregar ou sair da página descarta o que foi digitado, sem aviso (CA13).
Como o cálculo não depende do servidor, uma queda de rede depois que a tela
carregou não afeta o resultado. Não há jornada desta história em
`docs/user-flows.md`.

## Assume que

Nenhuma premissa.

## Dúvidas em aberto

| #   | Dúvida | Quem responde |
| --- | ------ | ------------- |
