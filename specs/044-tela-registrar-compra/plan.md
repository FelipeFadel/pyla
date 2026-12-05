# Plano — Issue #44

## Decisões técnicas

- **Só o web.** Nenhum arquivo de `apps/api` muda e nenhuma dependência nova entra.
- **Feature nova `apps/web/src/features/purchases/`**, com `pages/`, `components/` e `api/` (`architecture.md` §4).
- **Rotas**, atrás do `RequireSession` e com lazy loading:
  - `/compras`: lista;
  - `/compras/nova`: formulário;
  - `/compras/:id`: detalhe.
  - A `HomePage` ganha o link "Minhas compras".
- **Contrato já existente:** `GET /purchases`, `GET /purchases/:id`, `POST /purchases`, `GET /products?search=` e `GET /categories`, sempre por `shared/http`.
- **Hooks de servidor** em `api/` com `data`, `loading`, `error` e `refetch`, ignorando resposta obsoleta. A busca de sugestões espera 300 ms depois da última tecla.
- **Valores:** funções puras para ler texto com vírgula, converter em centavos e calcular o subtotal só com inteiros (quantidade em milésimos), arredondando como a API. Unidades: kg, g, L, mL, un → `KG`, `G`, `L`, `ML`, `UNIT`.
- **Data de hoje** calculada em `America/Sao_Paulo`.
- **Erros da API:** `details[].field` (`date`, `storeName`, `paidTotalCents`, `items.N.campo`) é ligado ao campo ou item da tela.
- **Cópia local:** `localStorage`, chave `pyla:compra:<userId>`, com `savedAt` e o formulário. O `userId` vem da sessão. É gravada a cada alteração, então não há aviso ao sair da tela. Toda leitura e escrita tolera falha. O código leva `// TODO` apontando a premissa do rascunho no servidor.
- **Testes:** Vitest com Testing Library, `fetch` simulado, consultas por papel e rótulo.

## Tarefas

- [x] **Tarefa 1 — Listar as compras**
  - Cobre: CA18, CA19, CA22 (lista), CA23 (lista)
  - Teste primeiro: em `/compras`, as compras aparecem na ordem recebida, com data, loja ou "Sem loja informada", total e itens; lista vazia mostra o convite; falha mostra "Tentar de novo"; sem sessão vai ao login. Falha porque a rota não existe.
  - Arquivos previstos: `features/purchases/{api,pages}/`, `app/routes.tsx`, `features/auth/pages/HomePage.tsx`

- [x] **Tarefa 2 — Mostrar o detalhe de uma compra**
  - Cobre: CA20, CA21, CA22 (detalhe), CA23 (detalhe)
  - Teste primeiro: em `/compras/:id` aparecem itens, soma, desconto de caixa e total; 404 e 400 mostram "Compra não encontrada" com link para a lista; falha mostra "Tentar de novo". Falha porque a rota não existe.
  - Arquivos previstos: `features/purchases/{api,pages}/`, `app/routes.tsx`

- [x] **Tarefa 3 — Montar o formulário que insere item de produto novo**
  - Cobre: CA1, CA2, CA6 (categoria), CA22 (categorias), CA23 (formulário)
  - Teste primeiro: o formulário abre com a data de hoje, loja vazia e sem itens; ao inserir um item, ele aparece com o subtotal e a soma muda, inclusive no arredondamento de meio centavo. Falha porque a tela não existe.
  - Arquivos previstos: `features/purchases/{api,components,pages}/`, `app/routes.tsx`

- [x] **Tarefa 4 — Validar, editar e remover itens**
  - Cobre: CA3, CA4
  - Teste primeiro: cada caso inválido do CA3 não insere o item e mostra a mensagem ligada ao campo; editar e remover atualizam lista e soma. Falha porque hoje todo item entra e não há ações.
  - Arquivos previstos: `features/purchases/components/`

- [x] **Tarefa 5 — Sugerir produtos já registrados**
  - Cobre: CA5, CA6 (falha na busca)
  - Teste primeiro: digitar parte do nome lista as sugestões; escolher uma esconde a categoria e o item guarda o `productId`; busca com erro não impede o produto novo. Falha porque não há busca.
  - Arquivos previstos: `features/purchases/{api,components}/`

- [x] **Tarefa 6 — Confirmar a compra**
  - Cobre: CA7 (envio e diferença de caixa), CA9 (gravar e abrir o detalhe), CA10
  - Teste primeiro: o corpo do `POST /purchases` tem centavos, unidades da API e omite loja e total vazios; abre o detalhe com aviso de sucesso; dois cliques geram um envio. Falha porque não há confirmação.
  - Arquivos previstos: `features/purchases/{api,components,pages}/`

- [x] **Tarefa 7 — Barrar a compra inválida antes do envio**
  - Cobre: CA8
  - Teste primeiro: total maior que a soma, data futura ou vazia e lista sem itens não chamam a API e mostram o que corrigir. Falha porque hoje a compra é enviada.
  - Arquivos previstos: `features/purchases/{components,pages}/`

- [x] **Tarefa 8 — Tratar a recusa e a falha do envio**
  - Cobre: CA11, CA12
  - Teste primeiro: 400 com `details` mostra a mensagem no campo ou item e mantém o formulário; 404 mostra no topo; falha de rede e 500 avisam que a compra pode ter sido salva, com link para a lista. Falha porque os erros não são tratados.
  - Arquivos previstos: `features/purchases/{components,pages}/`

- [x] **Tarefa 9 — Guardar o formulário no navegador**
  - Cobre: CA13, CA16, CA17, CA9 (apagar a cópia)
  - Teste primeiro: cada alteração grava a cópia na chave do usuário, sem chamar a API; outro usuário não a altera; com `localStorage` lançando erro o registro funciona; confirmar apaga a cópia. Falha porque nada é gravado.
  - Arquivos previstos: `features/purchases/{components,pages}/`

- [x] **Tarefa 10 — Retomar ou descartar a compra guardada**
  - Cobre: CA14, CA15
  - Teste primeiro: com cópia de até 7 dias a tela pergunta; retomar restaura e descartar apaga; cópia vencida ou ilegível é apagada sem perguntar. Falha porque a tela abre sempre em branco.
  - Arquivos previstos: `features/purchases/{components,pages}/`

## Critérios sem tarefa

