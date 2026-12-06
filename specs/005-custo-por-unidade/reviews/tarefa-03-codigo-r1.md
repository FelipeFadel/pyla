# Parecer de Código — Tarefa 3

**Veredito:** APONTAMENTOS

Testes: 21 arquivos e 339 testes passaram. O lint (`oxlint`) saiu sem apontamentos. Nenhum arquivo foi alterado por mim.

Caminhos relativos a `/home/felipe/topicos-especiais/pyla/apps/web/src/`.

## Apontamentos (bloqueiam)

1. **A regra de leitura e validação de preço e tamanho foi copiada do registro de item** — `features/compare/validation.ts:7-51` (original em `features/purchases/itemForm.ts`: `NumberRule`, `readNumber`, `readRequired` e os blocos `packageSize` e `fullPrice` de `readItem`)

   Regra violada: `docs/architecture.md` §4, "o lugar natural para algo compartilhado é `shared/`", e o critério de reprovação "duplicação de regra que já existe em outro lugar do repo". O plano também decide que as duas features usam a mesma regra de leitura e os mesmos limites.

   O que está repetido:
   - `readPositive` é `readRequired` somado a `readNumber`, com `min` fixo em 1. O tratamento do "-1" veio junto, com o mesmo comentário.
   - A interface `NumberRule` é quase a mesma.
   - As mensagens de preço (`missing`, `invalid`, `tooSmall`, `tooBig`) e as de tamanho são idênticas, palavra por palavra.

   O diff já levou os dois limites para `shared/limits`, mas deixou nas duas features a regra que os aplica.

   Prejuízo concreto: uma mudança em um dos lados (aceitar outro formato de número, corrigir o caso do sinal negativo, reescrever uma mensagem, mudar o máximo) não chega ao outro. O mesmo texto passa a ser aceito no registro de item e recusado na comparação, ou o contrário. Os testes não acusam, porque cada feature testa a própria cópia.

   Direção sugerida: mover para `shared/` o leitor de número e as regras de preço e de tamanho, e fazer `itemForm.ts` e `validation.ts` usarem esse mesmo código. Em `compare/` ficaria só a regra do inteiro na unidade "unidade". Se a regra da contagem inteira também valer no registro de item, não verifiquei isso como parte desta tarefa.

## Sugestões (não bloqueiam)

- **Máximo escrito à mão na mensagem** (`features/compare/validation.ts:50`): `99999,999` não deriva de `PACKAGE_SIZE_MAX_MILLIS`, ao contrário da mensagem de preço, que usa a constante. Mudar o limite em `shared/limits` deixaria a mensagem errada. Vale resolver junto com o apontamento 1.
- **`onBlur` no `div` que envolve o campo** (`features/compare/pages/CompareUnitCostPage.tsx`): funciona porque o blur do React propaga, mas depende de o `div` conter só aquele controle. Uma prop `onBlur` em `TextField` (`shared/form/Field.tsx`) deixaria isso explícito. O `div` com `min-w-0` existe só para carregar o evento.
- **Id repetido**: `` `${id}-price` `` e `` `${id}-package-size` `` aparecem três vezes cada no JSX. Uma constante local evitaria que a chave de `leftFields` divergisse do id do campo.
- **Importação nos dois sentidos**: `unitCost.ts` importa `validation.ts`, e este importa o tipo `Unit` de `unitCost.ts`. Como é `import type`, não há efeito em execução.

## Observações fora do escopo deste diff

- `docs/architecture.md` se contradiz sobre a hospedagem do web: o §5.3 diz Static Site no Render, e o §7 diz Vercel, com duas origens. É candidata a Issue de manutenção.
- Os limites também estão em `apps/api/src/purchases/dto/create-purchase.dto.ts`. É esperado, pois não há pacote compartilhado entre os apps. Registro apenas que a sincronia é manual.
