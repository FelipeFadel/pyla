import { render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../../app/routes'
import { jsonResponse, stubFetch } from '../../auth/pages/testHelpers'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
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
    // Inserir item não envia nada.
    expect(callsTo(fetchMock, /\/purchases/)).toHaveLength(0)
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
})
