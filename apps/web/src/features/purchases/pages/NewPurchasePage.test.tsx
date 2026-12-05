import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../../app/routes'
import { jsonResponse, stubFetch } from '../../auth/pages/testHelpers'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

// Entra pelas rotas da aplicação: cobre a rota /compras/nova e a proteção de sessão.
function renderForm() {
  const router = createMemoryRouter(routes, { initialEntries: ['/compras/nova'] })
  return render(<RouterProvider router={router} />)
}

const session = () => jsonResponse(200, { data: { id: 'u1', email: 'a@b.com', role: 'CUSTOMER' } })

const categories = () =>
  jsonResponse(200, {
    data: [
      { id: 'c1', name: 'Laticínios' },
      { id: 'c2', name: 'Mercearia' },
    ],
  })

interface TypedItem {
  name: string
  category: string
  quantity: string
  size: string
  unit: string
  price: string
  discount?: string
}

const rice: TypedItem = {
  name: 'Arroz Branco',
  category: 'Mercearia',
  quantity: '2',
  size: '5',
  unit: 'kg',
  price: '28,50',
  discount: '2,00',
}

async function insertItem(user: UserEvent, item: TypedItem) {
  await screen.findByRole('option', { name: item.category })
  await user.type(screen.getByLabelText('Produto'), item.name)
  await user.selectOptions(screen.getByLabelText('Categoria'), item.category)
  await user.type(screen.getByLabelText('Quantidade'), item.quantity)
  await user.type(screen.getByLabelText('Tamanho da embalagem'), item.size)
  await user.selectOptions(screen.getByLabelText('Unidade'), item.unit)
  await user.type(screen.getByLabelText('Preço cheio (R$)'), item.price)
  if (item.discount) {
    await user.type(screen.getByLabelText('Desconto (R$, opcional)'), item.discount)
  }
  await user.click(screen.getByRole('button', { name: 'Inserir item na lista' }))
}

const rows = () =>
  within(screen.getByRole('list', { name: 'Itens da compra' })).getAllByRole('listitem')

const sum = () => screen.getByRole('group', { name: 'Soma dos itens' })

const subtotal = (row: HTMLElement) => within(row).getByRole('group', { name: 'Subtotal' })

const LABELS = {
  name: 'Produto',
  category: 'Categoria',
  quantity: 'Quantidade',
  size: 'Tamanho da embalagem',
  price: 'Preço cheio (R$)',
  discount: 'Desconto (R$, opcional)',
} as const

type FieldName = keyof typeof LABELS

const field = (name: FieldName) => screen.getByLabelText(LABELS[name])

// Preenche de uma vez, sem simular tecla por tecla: para os muitos casos inválidos.
async function fillItem(values: Partial<Record<FieldName, string>>) {
  await screen.findByRole('option', { name: 'Mercearia' })
  const filled = {
    name: 'Arroz',
    category: 'c2',
    quantity: '2',
    size: '5',
    price: '10,00',
    discount: '',
    ...values,
  }
  for (const [name, value] of Object.entries(filled)) {
    fireEvent.change(field(name as FieldName), { target: { value } })
  }
}

const submit = (name = 'Inserir item na lista') =>
  fireEvent.click(screen.getByRole('button', { name }))

const button = (name: string) => screen.getByRole('button', { name })

const callsTo = (fetchMock: ReturnType<typeof stubFetch>, path: RegExp) =>
  fetchMock.mock.calls.filter(([url]) => path.test(String(url)))

describe('Registrar compra (/compras/nova)', () => {
  it('abre com a data de hoje em São Paulo, loja em branco e nenhum item', async () => {
    // 02:00 UTC do dia 5 ainda é dia 4 em America/Sao_Paulo.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-05T02:00:00Z'))
    stubFetch(session(), categories())
    renderForm()

    expect(await screen.findByRole('heading', { name: 'Registrar compra' })).toBeInTheDocument()
    expect(screen.getByLabelText('Data da compra')).toHaveValue('2026-12-04')
    expect(screen.getByLabelText('Loja (opcional)')).toHaveValue('')
    expect(screen.getByText('Nenhum item na lista.')).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
    expect(sum()).toHaveTextContent(/R\$\s0,00/)
  })

  it('oferece as categorias do sistema e as unidades kg, g, L, mL e un', async () => {
    const fetchMock = stubFetch(session(), categories())
    renderForm()

    await screen.findByRole('option', { name: 'Mercearia' })
    const options = (label: string) =>
      within(screen.getByLabelText(label))
        .getAllByRole('option')
        .map((option) => option.textContent)
    expect(options('Categoria')).toEqual(['Escolha uma categoria', 'Laticínios', 'Mercearia'])
    expect(options('Unidade')).toEqual(['kg', 'g', 'L', 'mL', 'un'])
    expect(callsTo(fetchMock, /\/categories$/)).toHaveLength(1)
  })

  it('insere o item com o subtotal, atualiza a soma e limpa os campos', async () => {
    const user = userEvent.setup()
    const fetchMock = stubFetch(session(), categories())
    renderForm()

    // 2 × 28,50 − 2,00 = 55,00
    await insertItem(user, rice)

    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent('Arroz Branco')
    expect(rows()[0]).toHaveTextContent('Mercearia')
    expect(rows()[0]).toHaveTextContent(/2 × 5 kg/)
    expect(subtotal(rows()[0])).toHaveTextContent(/R\$\s55,00/)
    expect(sum()).toHaveTextContent(/R\$\s55,00/)
    expect(screen.queryByText('Nenhum item na lista.')).not.toBeInTheDocument()

    expect(screen.getByLabelText('Produto')).toHaveValue('')
    expect(screen.getByLabelText('Categoria')).toHaveValue('')
    expect(screen.getByLabelText('Quantidade')).toHaveValue('')
    expect(screen.getByLabelText('Tamanho da embalagem')).toHaveValue('')
    expect(screen.getByLabelText('Preço cheio (R$)')).toHaveValue('')
    expect(screen.getByLabelText('Desconto (R$, opcional)')).toHaveValue('')
    // Inserir item não envia nada.
    expect(callsTo(fetchMock, /\/purchases/)).toHaveLength(0)
  })

  it('arredonda meio centavo para cima e soma os itens', async () => {
    const user = userEvent.setup()
    stubFetch(session(), categories())
    renderForm()
    await insertItem(user, rice)

    // 1,5 × 3,33 = 4,995: meio centavo sobe para 5,00. Sem desconto.
    await insertItem(user, {
      name: 'Queijo Minas',
      category: 'Laticínios',
      quantity: '1,5',
      size: '0,5',
      unit: 'g',
      price: '3,33',
    })

    expect(rows()).toHaveLength(2)
    expect(rows()[1]).toHaveTextContent(/1,5 × 0,5 g/)
    expect(subtotal(rows()[1])).toHaveTextContent(/R\$\s5,00/)
    expect(sum()).toHaveTextContent(/R\$\s60,00/)
  })

  it('na falha das categorias mostra a mensagem e "Tentar de novo" sem perder o digitado', async () => {
    const user = userEvent.setup()
    stubFetch(session(), jsonResponse(500, { message: 'Erro interno.' }), categories())
    renderForm()

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno.')
    await user.type(screen.getByLabelText('Loja (opcional)'), 'Mercado Central')
    await user.type(screen.getByLabelText('Produto'), 'Arroz')

    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByRole('option', { name: 'Mercearia' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Loja (opcional)')).toHaveValue('Mercado Central')
    expect(screen.getByLabelText('Produto')).toHaveValue('Arroz')
  })

  it('leva ao login quem não tem sessão, sem buscar as categorias', async () => {
    const fetchMock = stubFetch(jsonResponse(401, { message: 'Não autenticado.' }))
    renderForm()

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(callsTo(fetchMock, /\/categories$/)).toHaveLength(0)
  })

  it.each<[string, FieldName, string, string]>([
    ['sem produto', 'name', '   ', 'Informe o nome do produto.'],
    [
      'nome com mais de 80 caracteres',
      'name',
      'a'.repeat(81),
      'O nome do produto deve ter no máximo 80 caracteres.',
    ],
    ['produto novo sem categoria', 'category', '', 'Escolha uma categoria.'],
    ['sem quantidade', 'quantity', '', 'Informe a quantidade.'],
    [
      'quantidade não numérica',
      'quantity',
      'duas',
      'A quantidade deve ser um número com até 3 casas decimais.',
    ],
    [
      'quantidade com 4 casas',
      'quantity',
      '1,0005',
      'A quantidade deve ser um número com até 3 casas decimais.',
    ],
    ['quantidade zero', 'quantity', '0', 'A quantidade deve ser maior que zero.'],
    ['quantidade negativa', 'quantity', '-1', 'A quantidade deve ser maior que zero.'],
    ['quantidade acima do limite', 'quantity', '10000', 'A quantidade deve ser no máximo 9999,999.'],
    ['sem tamanho', 'size', '', 'Informe o tamanho da embalagem.'],
    [
      'tamanho não numérico',
      'size',
      'grande',
      'O tamanho da embalagem deve ser um número com até 3 casas decimais.',
    ],
    ['tamanho zero', 'size', '0,000', 'O tamanho da embalagem deve ser maior que zero.'],
    ['tamanho negativo', 'size', '-5', 'O tamanho da embalagem deve ser maior que zero.'],
    [
      'tamanho acima do limite',
      'size',
      '100000',
      'O tamanho da embalagem deve ser no máximo 99999,999.',
    ],
    ['sem preço', 'price', '', 'Informe o preço.'],
    ['preço com ponto', 'price', '8.50', 'O preço deve ser um valor em reais, como 8,50.'],
    ['preço zero', 'price', '0,00', 'O preço deve ser maior que zero.'],
    ['preço negativo', 'price', '-8,50', 'O preço deve ser maior que zero.'],
    ['preço acima do limite', 'price', '100000,01', 'O preço deve ser no máximo R$\u00a0100.000,00.'],
    ['desconto não numérico', 'discount', 'um', 'O desconto deve ser um valor em reais, como 8,50.'],
    ['desconto negativo', 'discount', '-1,00', 'O desconto não pode ser negativo.'],
    [
      'desconto maior que o valor cheio',
      'discount',
      '20,01',
      'O desconto não pode passar do valor cheio do item (R$\u00a020,00).',
    ],
  // \u00a0: o Intl separa "R$" do número com um espaço não separável.
  ])('não insere item %s e mostra a mensagem no campo', async (_case, name, value, message) => {
    stubFetch(session(), categories())
    renderForm()
    await fillItem({ [name]: value })

    submit()

    expect(field(name)).toHaveAttribute('aria-invalid', 'true')
    expect(field(name)).toHaveAccessibleDescription(message)
    expect(screen.getByText('Nenhum item na lista.')).toBeInTheDocument()
    // O que foi digitado fica, e os outros campos não são acusados.
    expect(field(name)).toHaveValue(value)
    for (const other of Object.keys(LABELS) as FieldName[]) {
      if (other !== name) expect(field(other)).toHaveAttribute('aria-invalid', 'false')
    }
  })

  it('o desconto acima do limite de tamanho também é barrado', async () => {
    stubFetch(session(), categories())
    renderForm()
    // 100.000,00 × 9999 passa do maior inteiro que a API aceita como desconto.
    await fillItem({ price: '100000,00', quantity: '9999', discount: '21474836,48' })

    submit()

    expect(field('discount')).toHaveAccessibleDescription('O desconto é grande demais.')
    expect(screen.getByText('Nenhum item na lista.')).toBeInTheDocument()
  })

  it('mostra a mensagem em cada campo com problema e as tira quando o item é corrigido', async () => {
    stubFetch(session(), categories())
    renderForm()
    await screen.findByRole('option', { name: 'Mercearia' })

    submit()

    expect(field('name')).toHaveAccessibleDescription('Informe o nome do produto.')
    expect(field('category')).toHaveAccessibleDescription('Escolha uma categoria.')
    expect(field('quantity')).toHaveAccessibleDescription('Informe a quantidade.')
    expect(field('size')).toHaveAccessibleDescription('Informe o tamanho da embalagem.')
    expect(field('price')).toHaveAccessibleDescription('Informe o preço.')
    // Desconto é opcional.
    expect(field('discount')).toHaveAttribute('aria-invalid', 'false')

    // Nos limites o item ainda vale, com desconto igual ao valor cheio.
    await fillItem({
      name: 'a'.repeat(80),
      quantity: '9999,999',
      size: '99999,999',
      price: '0,01',
      discount: '100,00',
    })
    submit()

    expect(rows()).toHaveLength(1)
    for (const name of Object.keys(LABELS) as FieldName[]) {
      expect(field(name)).toHaveAttribute('aria-invalid', 'false')
    }
  })

  it('edita um item da lista e atualiza o subtotal e a soma', async () => {
    stubFetch(session(), categories())
    renderForm()
    await fillItem({ name: 'Arroz', quantity: '1,5', price: '1234,50', discount: '2,00' })
    submit()
    await fillItem({ name: 'Feijão', quantity: '1', price: '8,00' })
    submit()
    // Item começado e ainda não inserido: a edição não pode perdê-lo.
    fireEvent.change(field('name'), { target: { value: 'Café' } })

    fireEvent.click(button('Editar Arroz'))

    expect(screen.getByRole('heading', { name: 'Editar item' })).toBeInTheDocument()
    expect(field('name')).toHaveFocus()
    expect(field('name')).toHaveValue('Arroz')
    expect(field('category')).toHaveValue('c2')
    expect(field('quantity')).toHaveValue('1,5')
    expect(field('size')).toHaveValue('5')
    expect(screen.getByLabelText('Unidade')).toHaveValue('KG')
    expect(field('price')).toHaveValue('1234,50')
    expect(field('discount')).toHaveValue('2,00')

    fireEvent.change(field('name'), { target: { value: 'Arroz Integral' } })
    fireEvent.change(field('quantity'), { target: { value: '2' } })
    fireEvent.change(field('price'), { target: { value: '10,00' } })
    submit('Salvar item')

    // Mesma posição, sem item novo: 2 × 10,00 − 2,00 = 18,00; mais 8,00.
    expect(rows()).toHaveLength(2)
    expect(rows()[0]).toHaveTextContent('Arroz Integral')
    expect(subtotal(rows()[0])).toHaveTextContent(/R\$\s18,00/)
    expect(rows()[1]).toHaveTextContent('Feijão')
    expect(sum()).toHaveTextContent(/R\$\s26,00/)
    expect(screen.getByRole('heading', { name: 'Adicionar item' })).toBeInTheDocument()
    expect(field('name')).toHaveValue('Café')
  })

  it('não salva a edição inválida, e cancelar mantém o item como estava', async () => {
    stubFetch(session(), categories())
    renderForm()
    await fillItem({})
    submit()

    fireEvent.click(button('Editar Arroz'))
    fireEvent.change(field('quantity'), { target: { value: '0' } })
    submit('Salvar item')

    expect(field('quantity')).toHaveAccessibleDescription('A quantidade deve ser maior que zero.')
    expect(sum()).toHaveTextContent(/R\$\s20,00/)

    fireEvent.click(button('Cancelar edição'))

    expect(rows()).toHaveLength(1)
    expect(subtotal(rows()[0])).toHaveTextContent(/R\$\s20,00/)
    expect(field('quantity')).toHaveValue('')
    expect(field('quantity')).toHaveAttribute('aria-invalid', 'false')
    expect(button('Inserir item na lista')).toBeInTheDocument()
  })

  it('remove um item e atualiza a lista e a soma', async () => {
    stubFetch(session(), categories())
    renderForm()
    await fillItem({ name: 'Arroz' })
    submit()
    await fillItem({ name: 'Feijão', quantity: '1', price: '8,00' })
    submit()
    // Remover o item que está em edição encerra a edição.
    fireEvent.click(button('Editar Arroz'))

    fireEvent.click(button('Remover Arroz'))

    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent('Feijão')
    expect(sum()).toHaveTextContent(/R\$\s8,00/)
    expect(button('Inserir item na lista')).toBeInTheDocument()
    expect(field('name')).toHaveValue('')

    fireEvent.click(button('Remover Feijão'))

    expect(screen.getByText('Nenhum item na lista.')).toBeInTheDocument()
    expect(sum()).toHaveTextContent(/R\$\s0,00/)
  })
})

const riceProduct = {
  id: 'p1',
  name: 'Arroz Branco',
  category: { id: 'c2', name: 'Mercearia' },
}

const found = (...products: unknown[]) => jsonResponse(200, { data: products })

// Responde pelo endereço: a busca acontece em momentos que dependem do relógio.
function stubSearch(search: (term: string) => Response | Promise<Response>) {
  const fetchMock = vi.fn(async (url: string) => {
    const { pathname, searchParams } = new URL(url)
    if (pathname.endsWith('/auth/me')) return session()
    if (pathname.endsWith('/categories')) return categories()
    return search(searchParams.get('search') ?? '')
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const typeName = (value: string) => fireEvent.change(field('name'), { target: { value } })

const suggestions = () => screen.queryByRole('list', { name: 'Produtos já registrados' })

const suggestion = () => screen.findByRole('button', { name: /Arroz Branco.*Mercearia/ })

describe('Sugestão de produtos já registrados', () => {
  it('lista os produtos da pessoa, com nome e categoria, ao digitar parte do nome', async () => {
    const fetchMock = stubSearch(() => found(riceProduct))
    renderForm()
    await screen.findByRole('option', { name: 'Mercearia' })

    typeName(' arroz & ')

    expect(await suggestion()).toBeInTheDocument()
    expect(suggestions()).toBeInTheDocument()
    const calls = callsTo(fetchMock, /\/products/)
    expect(calls).toHaveLength(1)
    expect(String(calls[0][0])).toMatch(/\/products\?search=arroz%20%26$/)
  })

  it('escolhido pelo teclado, preenche o nome e não pede categoria, também na edição', async () => {
    const user = userEvent.setup()
    stubSearch(() => found(riceProduct))
    renderForm()
    await screen.findByRole('option', { name: 'Mercearia' })
    await user.type(field('name'), 'arr')
    await suggestion()

    await user.tab()
    expect(await suggestion()).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(field('name')).toHaveValue('Arroz Branco')
    expect(screen.queryByLabelText('Categoria')).not.toBeInTheDocument()
    expect(screen.getByText(/Categoria: Mercearia/)).toBeInTheDocument()
    expect(suggestions()).not.toBeInTheDocument()
    expect(field('quantity')).toHaveFocus()

    await user.type(field('quantity'), '2')
    await user.type(field('size'), '5')
    await user.type(field('price'), '10,00')
    submit()

    expect(rows()[0]).toHaveTextContent('Arroz Branco')
    expect(rows()[0]).toHaveTextContent('Mercearia')
    expect(field('category')).toHaveValue('')

    fireEvent.click(button('Editar Arroz Branco'))

    expect(screen.queryByLabelText('Categoria')).not.toBeInTheDocument()
    fireEvent.change(field('quantity'), { target: { value: '3' } })
    submit('Salvar item')
    fireEvent.click(button('Editar Arroz Branco'))
    expect(screen.queryByLabelText('Categoria')).not.toBeInTheDocument()

    // Outro nome é outro produto: a escolha se desfaz e a categoria volta a ser pedida.
    typeName('Arroz Integral')
    expect(field('category')).toHaveValue('')
    submit('Salvar item')
    expect(field('category')).toHaveAccessibleDescription('Escolha uma categoria.')
  })

  it('com a busca falhando, ainda insere o produto novo com a categoria escolhida', async () => {
    const fetchMock = stubSearch(() => jsonResponse(500, { message: 'Erro interno.' }))
    renderForm()
    await fillItem({})
    await vi.waitFor(() => expect(callsTo(fetchMock, /\/products/)).toHaveLength(1))

    expect(suggestions()).not.toBeInTheDocument()
    submit()

    expect(rows()[0]).toHaveTextContent('Arroz')
    expect(rows()[0]).toHaveTextContent('Mercearia')
  })

  it('só busca 300 ms depois da última tecla, e não busca nome em branco', async () => {
    const fetchMock = stubSearch(() => found())
    renderForm()
    await screen.findByRole('option', { name: 'Mercearia' })
    vi.useFakeTimers()
    const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
    const calls = () => callsTo(fetchMock, /\/products/)

    typeName('   ')
    await wait(1000)
    typeName('ar')
    await wait(299)
    typeName('arr')
    await wait(299)
    expect(calls()).toHaveLength(0)

    await wait(1)
    expect(calls()).toHaveLength(1)
    expect(String(calls()[0][0])).toMatch(/search=arr$/)
  })

  it('ignora a resposta de uma busca que ficou para trás', async () => {
    let answerOld: (response: Response) => void = () => {}
    const fetchMock = stubSearch((term) =>
      term === 'ar'
        ? new Promise<Response>((resolve) => {
            answerOld = resolve
          })
        : found(riceProduct),
    )
    renderForm()
    await screen.findByRole('option', { name: 'Mercearia' })
    typeName('ar')
    await vi.waitFor(() => expect(callsTo(fetchMock, /\/products/)).toHaveLength(1))
    typeName('arroz')
    await suggestion()

    await act(async () => answerOld(found({ ...riceProduct, id: 'p2', name: 'Arruda' })))

    expect(await suggestion()).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Arruda/ })).not.toBeInTheDocument()
  })
})

const savedPurchase = {
  id: 'compra-1',
  date: '2026-12-01',
  store: null,
  items: [],
  itemsTotalCents: 6500,
  cashDiscountCents: 0,
  totalCents: 6500,
}

const saved = () => jsonResponse(201, { data: savedPurchase })

// POST responde com `post`; o GET do detalhe devolve a compra gravada.
function stubSave(post: () => Response | Promise<Response> = saved) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const { pathname } = new URL(url)
    if (pathname.endsWith('/auth/me')) return session()
    if (pathname.endsWith('/categories')) return categories()
    if (pathname.endsWith('/products')) return found(riceProduct)
    if (init?.method === 'POST') return post()
    return jsonResponse(200, { data: savedPurchase })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const posts = (fetchMock: ReturnType<typeof stubSave>) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')

const sentBody = (fetchMock: ReturnType<typeof stubSave>) =>
  JSON.parse(String(posts(fetchMock)[0][1]?.body))

const paidTotal = () => screen.getByLabelText('Total pago (R$, opcional)')

const typePaidTotal = (value: string) => fireEvent.change(paidTotal(), { target: { value } })

const confirm = () => fireEvent.click(button('Confirmar compra'))

const difference = () => screen.queryByRole('group', { name: 'Diferença de caixa' })

async function insertRiceBag() {
  await fillItem({})
  submit()
}

describe('Confirmar a compra', () => {
  it('envia centavos e unidades da API, sem loja nem total quando em branco', async () => {
    const fetchMock = stubSave()
    renderForm()
    await insertRiceBag()
    await fillItem({ name: 'Leite', category: 'c1', quantity: '1,5', size: '500', price: '3,33' })
    fireEvent.change(screen.getByLabelText('Unidade'), { target: { value: 'ML' } })
    submit()
    fireEvent.change(screen.getByLabelText('Data da compra'), { target: { value: '2026-12-01' } })
    fireEvent.change(screen.getByLabelText('Loja (opcional)'), { target: { value: '   ' } })

    confirm()

    await vi.waitFor(() => expect(posts(fetchMock)).toHaveLength(1))
    const [url, init] = posts(fetchMock)[0]
    expect(String(url)).toMatch(/\/purchases$/)
    expect(init?.credentials).toBe('include')
    // Loja e total em branco ficam de fora do corpo, não vão vazios.
    expect(Object.keys(sentBody(fetchMock)).sort()).toEqual(['date', 'items'])
    expect(sentBody(fetchMock)).toEqual({
      date: '2026-12-01',
      items: [
        {
          name: 'Arroz',
          categoryId: 'c2',
          quantity: 2,
          packageSize: 5,
          unit: 'KG',
          fullPriceCents: 1000,
          discountCents: 0,
        },
        {
          name: 'Leite',
          categoryId: 'c1',
          quantity: 1.5,
          packageSize: 500,
          unit: 'ML',
          fullPriceCents: 333,
          discountCents: 0,
        },
      ],
    })
  })

  it('envia a loja, o total em centavos e o produto registrado só pelo productId', async () => {
    const fetchMock = stubSave()
    renderForm()
    await screen.findByRole('option', { name: 'Mercearia' })
    typeName('arr')
    fireEvent.click(await suggestion())
    fireEvent.change(field('quantity'), { target: { value: '2' } })
    fireEvent.change(field('size'), { target: { value: '5' } })
    fireEvent.change(field('price'), { target: { value: '28,50' } })
    fireEvent.change(field('discount'), { target: { value: '2' } })
    submit()
    fireEvent.change(screen.getByLabelText('Loja (opcional)'), {
      target: { value: '  Mercado Bom ' },
    })
    typePaidTotal('50,5')

    confirm()

    await vi.waitFor(() => expect(posts(fetchMock)).toHaveLength(1))
    expect(sentBody(fetchMock)).toMatchObject({ storeName: 'Mercado Bom', paidTotalCents: 5050 })
    expect(sentBody(fetchMock).items).toEqual([
      {
        productId: 'p1',
        quantity: 2,
        packageSize: 5,
        unit: 'KG',
        fullPriceCents: 2850,
        discountCents: 200,
      },
    ])
  })

  it('mostra a diferença de caixa antes de confirmar, só com total preenchido', async () => {
    const fetchMock = stubSave()
    renderForm()
    await insertRiceBag()
    expect(difference()).not.toBeInTheDocument()

    // Soma 20,00 − total pago 18,50.
    typePaidTotal('18,50')
    expect(difference()).toHaveTextContent(/R\$\s1,50/)

    typePaidTotal('   ')
    expect(difference()).not.toBeInTheDocument()
    expect(posts(fetchMock)).toHaveLength(0)
  })

  it('não envia um total pago ilegível e diz o formato no campo', async () => {
    const fetchMock = stubSave()
    renderForm()
    await insertRiceBag()
    typePaidTotal('18.50')

    confirm()

    expect(paidTotal()).toHaveAccessibleDescription(
      'O total pago deve ser um valor em reais, como 85,00.',
    )
    expect(difference()).not.toBeInTheDocument()
    expect(posts(fetchMock)).toHaveLength(0)

    typePaidTotal('18,50')
    expect(paidTotal()).not.toHaveAccessibleDescription()
  })

  it('com um item em edição não envia, para não perder o que foi digitado', async () => {
    const fetchMock = stubSave()
    renderForm()
    await insertRiceBag()
    fireEvent.click(button('Editar Arroz'))
    fireEvent.change(field('quantity'), { target: { value: '3' } })

    confirm()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Salve ou cancele a edição do item antes de confirmar.',
    )
    expect(field('quantity')).toHaveValue('3')
    expect(posts(fetchMock)).toHaveLength(0)

    submit('Salvar item')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    confirm()
    await vi.waitFor(() => expect(posts(fetchMock)).toHaveLength(1))
    expect(sentBody(fetchMock).items[0].quantity).toBe(3)
  })

  it('abre o detalhe da compra gravada com o aviso de sucesso', async () => {
    const fetchMock = stubSave()
    renderForm()
    await insertRiceBag()

    confirm()

    // O dado do GET /purchases/:id já na tela, junto do aviso.
    expect(await screen.findByText('Sem loja informada')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Detalhe da compra' })).toBeInTheDocument()
    expect(screen.getByText('Compra registrada com sucesso.')).toBeInTheDocument()
    expect(callsTo(fetchMock, /\/purchases\/compra-1$/)).toHaveLength(1)
  })

  it('não envia de novo enquanto o primeiro envio está em andamento', async () => {
    let answer: (response: Response) => void = () => {}
    const fetchMock = stubSave(() => new Promise<Response>((resolve) => (answer = resolve)))
    renderForm()
    await insertRiceBag()
    const form = button('Confirmar compra').closest('form')!

    // Dois envios no mesmo instante, antes de a tela se redesenhar.
    act(() => {
      form.requestSubmit()
      form.requestSubmit()
    })

    expect(button('Enviando…')).toBeDisabled()
    fireEvent.submit(form)
    expect(posts(fetchMock)).toHaveLength(1)

    await act(async () => answer(saved()))
    expect(await screen.findByRole('heading', { name: 'Detalhe da compra' })).toBeInTheDocument()
    expect(posts(fetchMock)).toHaveLength(1)
  })

  it('depois do sucesso, com o detalhe ainda carregando, não libera outro envio', async () => {
    const holdDetail = (list: RouteObject[]): RouteObject[] =>
      list.map((route) => {
        if (route.path === '/compras/:id') return { ...route, lazy: () => new Promise<never>(() => {}) }
        return route.children ? { ...route, children: holdDetail(route.children) } : { ...route }
      })
    const fetchMock = stubSave()
    const router = createMemoryRouter(holdDetail(routes), { initialEntries: ['/compras/nova'] })
    render(<RouterProvider router={router} />)
    await insertRiceBag()
    const form = button('Confirmar compra').closest('form')!

    await act(async () => confirm())

    expect(button('Enviando…')).toBeDisabled()
    await act(async () => {
      fireEvent.submit(form)
    })
    expect(posts(fetchMock)).toHaveLength(1)
  })

  it('ignora a resposta que chega depois de a pessoa sair da tela', async () => {
    let answer: (response: Response) => void = () => {}
    stubSave(() => new Promise<Response>((resolve) => (answer = resolve)))
    const router = createMemoryRouter(routes, { initialEntries: ['/compras/nova'] })
    render(<RouterProvider router={router} />)
    await insertRiceBag()
    confirm()

    await act(() => router.navigate('/'))
    await act(async () => answer(saved()))

    expect(router.state.location.pathname).toBe('/')
  })
})

const dateField = () => screen.getByLabelText('Data da compra')

const typeDate = (value: string) => fireEvent.change(dateField(), { target: { value } })

describe('Barrar a compra inválida antes do envio', () => {
  // 02:00 UTC do dia 5 ainda é dia 4 em America/Sao_Paulo.
  async function openForm() {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-05T02:00:00Z'))
    const fetchMock = stubSave()
    renderForm()
    await screen.findByRole('option', { name: 'Mercearia' })
    return fetchMock
  }

  it('sem nenhum item não envia e pede para inserir um', async () => {
    const fetchMock = await openForm()

    confirm()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Insira ao menos um item antes de confirmar.',
    )
    expect(posts(fetchMock)).toHaveLength(0)

    await insertRiceBag()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['vazia', '', 'Informe a data da compra.'],
    ['futura', '2026-12-05', 'A data da compra não pode estar no futuro.'],
  ])('com a data %s não envia e diz o que corrigir no campo', async (_case, date, message) => {
    const fetchMock = await openForm()
    await insertRiceBag()
    typeDate(date)

    confirm()

    expect(dateField()).toHaveAttribute('aria-invalid', 'true')
    expect(dateField()).toHaveAccessibleDescription(message)
    expect(posts(fetchMock)).toHaveLength(0)

    typeDate('2026-12-04')
    expect(dateField()).toHaveAttribute('aria-invalid', 'false')
  })

  it('com total pago maior que a soma não envia; igual à soma envia', async () => {
    const fetchMock = await openForm()
    await insertRiceBag()
    typePaidTotal('20,01')

    confirm()

    // \u00a0: o Intl separa "R$" do número com um espaço não separável.
    expect(paidTotal()).toHaveAccessibleDescription(
      'O total pago não pode passar da soma dos itens (R$\u00a020,00).',
    )
    expect(posts(fetchMock)).toHaveLength(0)

    typePaidTotal('20,00')
    expect(paidTotal()).toHaveAttribute('aria-invalid', 'false')
    confirm()
    await vi.waitFor(() => expect(posts(fetchMock)).toHaveLength(1))
    expect(sentBody(fetchMock)).toMatchObject({ date: '2026-12-04', paidTotalCents: 2000 })
  })

  it('mostra todos os problemas de uma vez, só na tentativa de confirmar', async () => {
    const fetchMock = await openForm()
    typeDate('')
    typePaidTotal('18.50')
    expect(dateField()).toHaveAttribute('aria-invalid', 'false')
    expect(paidTotal()).toHaveAttribute('aria-invalid', 'false')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    confirm()

    expect(dateField()).toHaveAccessibleDescription('Informe a data da compra.')
    expect(paidTotal()).toHaveAccessibleDescription(
      'O total pago deve ser um valor em reais, como 85,00.',
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Insira ao menos um item antes de confirmar.',
    )
    expect(posts(fetchMock)).toHaveLength(0)
  })
})

const refused = (status: number, message: string, details?: Array<[string, string]>) => () =>
  jsonResponse(status, {
    statusCode: status,
    message,
    details: details?.map(([name, text]) => ({ field: name, messages: [text] })),
  })

describe('Recusa e falha do envio', () => {
  const store = () => screen.getByLabelText('Loja (opcional)')

  // Duas linhas, loja e total preenchidos: o que não pode se perder.
  async function fillPurchase() {
    renderForm()
    await insertRiceBag()
    await fillItem({ name: 'Leite', category: 'c1' })
    submit()
    fireEvent.change(store(), { target: { value: 'Mercado Bom' } })
    typePaidTotal('30,00')
  }

  function expectFormKept() {
    expect(store()).toHaveValue('Mercado Bom')
    expect(paidTotal()).toHaveValue('30,00')
    expect(rows()).toHaveLength(2)
    expect(button('Confirmar compra')).toBeEnabled()
  }

  it('no 400 mostra cada mensagem no campo ou item indicado e mantém o formulário', async () => {
    stubSave(
      refused(400, 'Dados inválidos.', [
        ['date', 'Data recusada.'],
        ['storeName', 'Loja recusada.'],
        ['paidTotalCents', 'Total recusado.'],
        ['items.1.categoryId', 'Categoria recusada.'],
        ['items.1.quantity', 'Quantidade recusada.'],
      ]),
    )
    await fillPurchase()

    confirm()

    await vi.waitFor(() => expect(dateField()).toHaveAccessibleDescription('Data recusada.'))
    expect(store()).toHaveAccessibleDescription('Loja recusada.')
    expect(paidTotal()).toHaveAccessibleDescription('Total recusado.')
    const [first, second] = rows()
    expect(second).toHaveAccessibleDescription('Categoria recusada. Quantidade recusada.')
    expect(within(second).getByRole('alert')).toBeInTheDocument()
    expect(first).not.toHaveTextContent('recusada')
    // Tudo tem lugar: não há mensagem no topo.
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expectFormKept()

    // Corrigido o campo, a mensagem dele sai.
    typeDate('2026-12-01')
    expect(dateField()).toHaveAttribute('aria-invalid', 'false')
  })

  it('a mensagem acompanha o item enviado, não a posição na lista', async () => {
    stubSave(refused(400, 'Dados inválidos.', [['items.1.name', 'Nome recusado.']]))
    await fillPurchase()
    confirm()
    await screen.findByText('Nome recusado.')

    fireEvent.click(button('Remover Arroz'))
    expect(rows()[0]).toHaveTextContent('Nome recusado.')

    // Removido o item recusado, o que entra no lugar dele não herda a mensagem.
    fireEvent.click(button('Remover Leite'))
    await fillItem({ name: 'Café' })
    submit()
    expect(screen.queryByText('Nome recusado.')).not.toBeInTheDocument()
  })

  it.each([
    ['404 sem indicação', refused(404, 'Produto não encontrado.'), 'Produto não encontrado.'],
    [
      '400 com campo que a tela não tem',
      refused(400, 'Dados inválidos.', [['items', 'Informe no máximo 100 itens.']]),
      'Informe no máximo 100 itens.',
    ],
  ])('no %s mostra a mensagem no topo', async (_case, post, message) => {
    stubSave(post)
    await fillPurchase()

    confirm()

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.queryByRole('link', { name: 'Ver minhas compras' })).not.toBeInTheDocument()
    expectFormKept()
  })

  it.each([
    ['falha de rede', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['erro 500', refused(500, 'Erro interno do servidor.')],
    ['resposta de sucesso que se perde no meio', () => new Response('{"data":', { status: 201 })],
  ])('na %s avisa que a compra pode ter sido salva e leva à lista', async (_case, post) => {
    const fetchMock = stubSave(post)
    await fillPurchase()

    confirm()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('A compra pode ou não ter sido salva.')
    expect(alert).toHaveTextContent('Confira a lista de compras antes de reenviar.')
    expect(within(alert).getByRole('link', { name: 'Ver minhas compras' })).toHaveAttribute(
      'href',
      '/compras',
    )
    expectFormKept()

    // Nova tentativa continua possível.
    confirm()
    await vi.waitFor(() => expect(posts(fetchMock)).toHaveLength(2))
  })
})

describe('Reenvio barrado depois de uma falha', () => {
  it.each([
    ['item em edição', () => fireEvent.click(button('Editar Arroz'))],
    ['formulário inválido', () => typeDate('')],
  ])('com %s mantém o aviso de compra incerta e o link', async (_case, block) => {
    const fetchMock = stubSave(refused(500, 'Erro interno do servidor.'))
    renderForm()
    await insertRiceBag()
    confirm()
    await screen.findByRole('link', { name: 'Ver minhas compras' })

    block()
    confirm()

    expect(screen.getByRole('link', { name: 'Ver minhas compras' })).toBeInTheDocument()
    expect(posts(fetchMock)).toHaveLength(1)
  })
})

const KEY = 'pyla:compra:u1'

const storedCopy = () => JSON.parse(localStorage.getItem(KEY) ?? 'null')

const typeStore = (value: string) =>
  fireEvent.change(screen.getByLabelText('Loja (opcional)'), { target: { value } })

describe('Guardar o formulário no navegador', () => {
  async function openForm(post?: () => Response | Promise<Response>) {
    const fetchMock = stubSave(post)
    const router = createMemoryRouter(routes, { initialEntries: ['/compras/nova'] })
    render(<RouterProvider router={router} />)
    await screen.findByRole('option', { name: 'Mercearia' })
    return { fetchMock, router }
  }

  it('grava a cada alteração na chave do usuário, sem enviar nada à API', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-05T15:00:00Z'))
    const { fetchMock, router } = await openForm()

    typeStore('Mercado Bom')
    expect(storedCopy()).toEqual({
      savedAt: Date.parse('2026-12-05T15:00:00Z'),
      form: { date: '2026-12-05', storeName: 'Mercado Bom', paidTotal: '', items: [] },
    })

    vi.setSystemTime(new Date('2026-12-05T15:01:00Z'))
    typeDate('2026-12-01')
    expect(storedCopy()).toMatchObject({
      savedAt: Date.parse('2026-12-05T15:01:00Z'),
      form: { date: '2026-12-01' },
    })

    typePaidTotal('18,5')
    expect(storedCopy().form.paidTotal).toBe('18,5')

    await insertRiceBag()
    expect(storedCopy().form.items).toEqual([
      expect.objectContaining({ name: 'Arroz', quantityMillis: 2000, fullPriceCents: 1000 }),
    ])

    fireEvent.click(button('Editar Arroz'))
    fireEvent.change(field('quantity'), { target: { value: '3' } })
    submit('Salvar item')
    expect(storedCopy().form.items[0].quantityMillis).toBe(3000)

    fireEvent.click(button('Remover Arroz'))
    expect(storedCopy().form.items).toEqual([])

    // Voltar ao que era também é alteração.
    typeStore('')
    expect(storedCopy().form.storeName).toBe('')

    // Sair da tela não apaga o que foi guardado.
    await act(() => router.navigate('/'))
    expect(storedCopy().form.paidTotal).toBe('18,5')
    expect(callsTo(fetchMock, /\/purchases/)).toHaveLength(0)
  })

  it('aberto sem alterações, não grava nada', async () => {
    await openForm()

    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('não mostra, não altera e não apaga a cópia de outro usuário', async () => {
    const other = JSON.stringify({ savedAt: 1, form: { storeName: 'De outra pessoa' } })
    localStorage.setItem('pyla:compra:u2', other)
    await openForm()
    expect(screen.getByLabelText('Loja (opcional)')).toHaveValue('')

    await insertRiceBag()
    confirm()

    await screen.findByRole('heading', { name: 'Detalhe da compra' })
    expect(localStorage.getItem('pyla:compra:u2')).toBe(other)
  })

  it('com o navegador recusando guardar dados, registra a compra normalmente', async () => {
    const denied = () => {
      throw new DOMException('negado', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(denied)
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denied)
    const { fetchMock } = await openForm()
    await insertRiceBag()

    confirm()

    expect(await screen.findByRole('heading', { name: 'Detalhe da compra' })).toBeInTheDocument()
    expect(posts(fetchMock)).toHaveLength(1)
    expect(write).toHaveBeenCalled()
  })

  it('apaga a cópia quando a compra é gravada, e só então', async () => {
    let answer: (response: Response) => void = () => {}
    await openForm(() => new Promise<Response>((resolve) => (answer = resolve)))
    await insertRiceBag()

    confirm()
    expect(storedCopy().form.items).toHaveLength(1)
    // Alteração feita durante o envio não impede a limpeza.
    typeStore('Mercado Bom')

    await act(async () => answer(saved()))
    await screen.findByRole('heading', { name: 'Detalhe da compra' })
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('mantém a cópia quando o envio falha', async () => {
    await openForm(refused(500, 'Erro interno do servidor.'))
    await insertRiceBag()

    confirm()

    await screen.findByRole('alert')
    expect(storedCopy().form.items).toHaveLength(1)
  })

  it('apaga a cópia da compra gravada depois de a pessoa sair da tela', async () => {
    let answer: (response: Response) => void = () => {}
    const { router } = await openForm(
      () => new Promise<Response>((resolve) => (answer = resolve)),
    )
    await insertRiceBag()
    confirm()

    await act(() => router.navigate('/'))
    await act(async () => answer(saved()))

    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('não retoma a compra que foi gravada enquanto a pergunta estava na tela', async () => {
    let answer: (response: Response) => void = () => {}
    const { router } = await openForm(
      () => new Promise<Response>((resolve) => (answer = resolve)),
    )
    await insertRiceBag()
    confirm()

    await act(() => router.navigate('/'))
    await act(() => router.navigate('/compras/nova'))
    const resume = await screen.findByRole('button', { name: 'Retomar' })
    await act(async () => answer(saved()))
    fireEvent.click(resume)

    expect(await screen.findByText('Nenhum item na lista.')).toBeInTheDocument()
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('a resposta atrasada não apaga a cópia de um formulário começado depois', async () => {
    let answer: (response: Response) => void = () => {}
    const { router } = await openForm(
      () => new Promise<Response>((resolve) => (answer = resolve)),
    )
    await insertRiceBag()
    confirm()

    await act(() => router.navigate('/'))
    await act(() => router.navigate('/compras/nova'))
    fireEvent.click(await screen.findByRole('button', { name: 'Descartar' }))
    await screen.findByRole('option', { name: 'Mercearia' })
    typeStore('Outra compra')
    await act(async () => answer(saved()))

    expect(storedCopy().form.storeName).toBe('Outra compra')
  })
})

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2026-12-05T15:00:00Z')

const keptItem = {
  id: 7,
  name: 'Arroz',
  categoryId: 'c2',
  categoryName: 'Mercearia',
  quantityMillis: 2000,
  packageSizeMillis: 5000,
  unit: 'KG',
  fullPriceCents: 1000,
  discountCents: 0,
}

const keptForm = {
  date: '2026-12-01',
  storeName: 'Mercado Bom',
  paidTotal: '18,50',
  items: [keptItem],
}

describe('Retomar ou descartar a compra guardada', () => {
  function keep(form: unknown = keptForm, age = DAY) {
    const copy = JSON.stringify({ savedAt: NOW - age, form })
    localStorage.setItem(KEY, copy)
    return copy
  }

  function open(post?: () => Response | Promise<Response>) {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(NOW))
    const fetchMock = stubSave(post)
    renderForm()
    return fetchMock
  }

  const question = () => screen.findByRole('region', { name: 'Retomar compra em andamento?' })

  const noQuestion = () =>
    expect(screen.queryByRole('button', { name: 'Retomar' })).not.toBeInTheDocument()

  async function resume() {
    await question()
    fireEvent.click(button('Retomar'))
    await screen.findByRole('option', { name: 'Mercearia' })
  }

  async function expectBlank() {
    await screen.findByRole('option', { name: 'Mercearia' })
    noQuestion()
    expect(dateField()).toHaveValue('2026-12-05')
    expect(screen.getByLabelText('Loja (opcional)')).toHaveValue('')
    expect(paidTotal()).toHaveValue('')
    expect(screen.getByText('Nenhum item na lista.')).toBeInTheDocument()
  }

  it.each([
    ['de um dia', DAY],
    ['de exatamente 7 dias', 7 * DAY],
  ])('com cópia %s pergunta antes de mostrar o formulário, sem alterá-la', async (_case, age) => {
    const copy = keep(keptForm, age)
    open()

    const prompt = await question()

    expect(within(prompt).getByRole('button', { name: 'Retomar' })).toBeInTheDocument()
    expect(within(prompt).getByRole('button', { name: 'Descartar' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Loja (opcional)')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirmar compra' })).not.toBeInTheDocument()
    expect(localStorage.getItem(KEY)).toBe(copy)
  })

  it('retomar restaura o formulário como estava, sem renovar o prazo da cópia', async () => {
    const copy = keep()
    open()

    await resume()

    noQuestion()
    expect(dateField()).toHaveValue('2026-12-01')
    expect(screen.getByLabelText('Loja (opcional)')).toHaveValue('Mercado Bom')
    expect(paidTotal()).toHaveValue('18,50')
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent('Arroz')
    expect(sum()).toHaveTextContent(/R\$\s20,00/)
    expect(localStorage.getItem(KEY)).toBe(copy)
  })

  it('nos itens retomados dá para inserir, editar e remover, e a cópia acompanha', async () => {
    keep()
    open()
    await resume()

    await fillItem({ name: 'Leite' })
    submit()
    fireEvent.click(button('Editar Leite'))
    fireEvent.change(field('quantity'), { target: { value: '3' } })
    submit('Salvar item')
    fireEvent.click(button('Remover Arroz'))

    expect(rows()).toHaveLength(1)
    expect(sum()).toHaveTextContent(/R\$\s30,00/)
    expect(storedCopy().savedAt).toBe(NOW)
    expect(storedCopy().form.items).toEqual([
      expect.objectContaining({ id: 8, name: 'Leite', quantityMillis: 3000 }),
    ])
  })

  it('retomada e confirmada sem alteração, a compra apaga a cópia', async () => {
    keep()
    const fetchMock = open()
    await resume()

    confirm()

    await screen.findByRole('heading', { name: 'Detalhe da compra' })
    expect(sentBody(fetchMock)).toMatchObject({ storeName: 'Mercado Bom', paidTotalCents: 1850 })
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('descartar apaga a cópia e abre em branco', async () => {
    keep()
    open()
    await question()

    fireEvent.click(button('Descartar'))

    await expectBlank()
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it.each<[string, Partial<typeof keptForm>]>([
    ['só a loja', { items: [], paidTotal: '' }],
    ['só o total pago', { items: [], storeName: '' }],
    ['só a data mudada', { items: [], storeName: '', paidTotal: '' }],
  ])('também pergunta quando a cópia tem %s', async (_case, part) => {
    keep({ ...keptForm, ...part })
    open()

    expect(await question()).toBeInTheDocument()
  })

  const broken = (form: unknown) => JSON.stringify({ savedAt: NOW, form })
  const brokenItem = (part: object) => broken({ ...keptForm, items: [{ ...keptItem, ...part }] })

  it.each([
    [
      'vencida há mais de 7 dias',
      JSON.stringify({ savedAt: NOW - 7 * DAY - 1, form: keptForm }),
    ],
    [
      'sem item, loja nem total, com a data de hoje',
      broken({ date: '2026-12-05', items: [], storeName: ' ', paidTotal: '' }),
    ],
    [
      'vazia de um dia anterior, com a data daquele dia',
      JSON.stringify({
        savedAt: NOW - DAY,
        form: { date: '2026-12-04', items: [], storeName: '', paidTotal: '' },
      }),
    ],
    ['que não é JSON', '{"savedAt":'],
    ['nula', 'null'],
    ['sem data de gravação', JSON.stringify({ form: keptForm })],
    ['sem formulário', JSON.stringify({ savedAt: NOW })],
    ['com loja que não é texto', broken({ ...keptForm, storeName: 3 })],
    ['com itens que não são lista', broken({ ...keptForm, items: {} })],
    ['com item nulo', broken({ ...keptForm, items: [null] })],
    ['com item sem nome', brokenItem({ name: undefined })],
    ['com valor que não é inteiro', brokenItem({ fullPriceCents: '1000' })],
    ['com unidade desconhecida', brokenItem({ unit: 'ARROBA' })],
    ['com produto inválido', brokenItem({ productId: 1 })],
    ['com ids repetidos', broken({ ...keptForm, items: [keptItem, keptItem] })],
  ])('apaga sem perguntar a cópia %s', async (_case, copy) => {
    localStorage.setItem(KEY, copy)
    open()

    await expectBlank()
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('não oferece a cópia de outro usuário', async () => {
    const other = keep()
    localStorage.removeItem(KEY)
    localStorage.setItem('pyla:compra:u2', other)
    open()

    await expectBlank()
    expect(localStorage.getItem('pyla:compra:u2')).toBe(other)
  })
})

describe('Limite de 100 itens', () => {
  async function openWith(count: number) {
    const items = Array.from({ length: count }, (_, i) => ({ ...keptItem, id: i + 1 }))
    localStorage.setItem(
      KEY,
      JSON.stringify({ savedAt: Date.now(), form: { ...keptForm, items } }),
    )
    stubSave()
    renderForm()
    fireEvent.click(await screen.findByRole('button', { name: 'Retomar' }))
  }

  const message = 'A compra aceita no máximo 100 itens.'

  it('o 100º item entra e o 101º não, com mensagem e o digitado mantido', async () => {
    await openWith(99)
    await fillItem({ name: 'Leite' })
    submit()
    expect(rows()).toHaveLength(100)
    expect(screen.queryByText(message)).not.toBeInTheDocument()

    await fillItem({ name: 'Café' })
    submit()

    expect(rows()).toHaveLength(100)
    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(field('name')).toHaveValue('Café')

    // Aberta uma vaga, a mensagem sai.
    fireEvent.click(screen.getAllByRole('button', { name: 'Remover Arroz' })[0])
    expect(screen.queryByText(message)).not.toBeInTheDocument()
  })

  it('com 100 na lista ainda edita um item', async () => {
    await openWith(100)

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar Arroz' })[0])
    await screen.findByRole('option', { name: 'Mercearia' })
    fireEvent.change(field('quantity'), { target: { value: '3' } })
    submit('Salvar item')

    expect(rows()).toHaveLength(100)
    expect(rows()[0]).toHaveTextContent('3 × 5 kg')
    expect(screen.queryByText(message)).not.toBeInTheDocument()
  })
})
