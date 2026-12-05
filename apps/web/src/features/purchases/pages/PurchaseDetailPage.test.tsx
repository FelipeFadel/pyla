import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../../app/routes'
import { jsonResponse, stubFetch } from '../../auth/pages/testHelpers'

afterEach(() => vi.unstubAllGlobals())

// Entra pelas rotas da aplicação: cobre a rota /compras/:id e a proteção de sessão.
function renderDetail(id = 'p1') {
  const router = createMemoryRouter(routes, { initialEntries: [`/compras/${id}`] })
  render(<RouterProvider router={router} />)
  return router
}

const session = () => jsonResponse(200, { data: { id: 'u1', email: 'a@b.com', role: 'CUSTOMER' } })

function item(id: string, name: string, category: string, fields: object) {
  return {
    id,
    product: { id: `prod-${id}`, name, categoryId: 'c1', category: { id: 'c1', name: category } },
    quantity: 1,
    packageSize: 1,
    unit: 'UNIT',
    fullPriceCents: 100,
    discountCents: 0,
    valueCents: 100,
    ...fields,
  }
}

// Soma, desconto de caixa e total não batem com os itens de propósito: a tela
// mostra o que a API calculou, sem refazer a conta.
const purchase = {
  id: 'p1',
  date: '2026-11-24',
  status: 'CONFIRMED',
  store: { id: 's1', name: 'Mercado Central' },
  items: [
    item('i1', 'Arroz Branco', 'Mercearia', {
      quantity: 2,
      packageSize: 5,
      unit: 'KG',
      fullPriceCents: 2850,
      discountCents: 200,
      valueCents: 5500,
    }),
    item('i2', 'Queijo Minas', 'Laticínios', {
      quantity: 1.255,
      packageSize: 500,
      unit: 'G',
      fullPriceCents: 1890,
      valueCents: 2372,
    }),
  ],
  itemsTotalCents: 123456,
  cashDiscountCents: 326,
  totalCents: 123130,
}

const detail = (data: unknown) => jsonResponse(200, { data })

// Texto do par "rótulo: valor" dentro de um trecho da tela.
function field(scope: HTMLElement, label: string) {
  return within(scope).getByText(label).parentElement
}

describe('Detalhe da compra (/compras/:id)', () => {
  it('mostra data, loja, soma dos itens, desconto de caixa e total', async () => {
    const fetchMock = stubFetch(session(), detail(purchase))
    renderDetail()

    expect(await screen.findByText('Mercado Central')).toBeInTheDocument()
    const page = screen.getByRole('main')
    expect(within(page).getByRole('heading', { level: 1 })).toHaveTextContent('Detalhe da compra')
    expect(page).toHaveTextContent('24/11/2026')
    expect(field(page, 'Soma dos itens')).toHaveTextContent(/R\$\s1\.234,56/)
    expect(field(page, 'Desconto de caixa')).toHaveTextContent(/R\$\s3,26/)
    expect(field(page, 'Total')).toHaveTextContent(/R\$\s1\.231,30/)

    expect(fetchMock.mock.calls[1][0]).toMatch(/\/purchases\/p1$/)
  })

  it('mostra cada item com produto, categoria, quantidade, tamanho, unidade e valores', async () => {
    stubFetch(session(), detail(purchase))
    renderDetail()

    const [rice, cheese] = await screen.findAllByRole('listitem')

    expect(within(rice).getByRole('heading', { name: 'Arroz Branco' })).toBeInTheDocument()
    expect(within(rice).getByText('Mercearia')).toBeInTheDocument()
    expect(field(rice, 'Quantidade')).toHaveTextContent(/Quantidade\s*2$/)
    expect(field(rice, 'Tamanho')).toHaveTextContent(/5 kg$/)
    expect(field(rice, 'Preço cheio')).toHaveTextContent(/R\$\s28,50/)
    expect(field(rice, 'Desconto')).toHaveTextContent(/R\$\s2,00/)
    expect(field(rice, 'Valor')).toHaveTextContent(/R\$\s55,00/)

    expect(within(cheese).getByRole('heading', { name: 'Queijo Minas' })).toBeInTheDocument()
    expect(within(cheese).getByText('Laticínios')).toBeInTheDocument()
    expect(field(cheese, 'Quantidade')).toHaveTextContent(/1,255$/)
    expect(field(cheese, 'Tamanho')).toHaveTextContent(/500 g$/)
    expect(field(cheese, 'Desconto')).toHaveTextContent(/R\$\s0,00/)
    expect(field(cheese, 'Valor')).toHaveTextContent(/R\$\s23,72/)
  })

  it.each([
    ['KG', 'kg'],
    ['G', 'g'],
    ['L', 'L'],
    ['ML', 'mL'],
    ['UNIT', 'un'],
  ])('mostra a unidade %s como %s', async (unit, label) => {
    const items = [item('i1', 'Produto', 'Mercearia', { packageSize: 1.5, unit })]
    stubFetch(session(), detail({ ...purchase, items }))
    renderDetail()

    const row = await screen.findByRole('listitem')
    expect(field(row, 'Tamanho')).toHaveTextContent(new RegExp(`1,5 ${label}$`))
  })

  it('sem loja mostra "Sem loja informada"', async () => {
    stubFetch(session(), detail({ ...purchase, store: null }))
    renderDetail()

    expect(await screen.findByText('Sem loja informada')).toBeInTheDocument()
  })

  it.each([
    [404, 'Compra não encontrada.'],
    [400, 'O id da compra deve ser um UUID válido.'],
  ])('em %i mostra "Compra não encontrada" com link para a lista', async (status, message) => {
    stubFetch(session(), jsonResponse(status, { message }))
    renderDetail('nao-existe')

    expect(
      await screen.findByRole('heading', { name: 'Compra não encontrada' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar para Minhas compras' })).toHaveAttribute(
      'href',
      '/compras',
    )
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument()
  })

  it('na falha mostra a mensagem e "Tentar de novo" busca outra vez', async () => {
    const user = userEvent.setup()
    stubFetch(session(), jsonResponse(500, { message: 'Erro interno.' }), detail(purchase))
    renderDetail()

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno.')
    expect(
      screen.queryByRole('heading', { name: 'Compra não encontrada' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByText('Mercado Central')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('ao trocar de compra não mostra a anterior enquanto a nova carrega', async () => {
    const fetchMock = stubFetch(session(), detail(purchase))
    const router = renderDetail()
    await screen.findByText('Mercado Central')

    // A segunda compra nunca responde: a tela fica carregando.
    fetchMock.mockReturnValue(new Promise(() => {}))
    await act(() => router.navigate('/compras/p2'))

    expect(screen.getByRole('status')).toHaveTextContent('Carregando…')
    expect(screen.queryByText('Mercado Central')).not.toBeInTheDocument()
  })

  it('leva ao login quem não tem sessão, sem buscar a compra', async () => {
    const fetchMock = stubFetch(jsonResponse(401, { message: 'Não autenticado.' }))
    renderDetail()

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
