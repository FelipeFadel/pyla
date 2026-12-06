import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../../app/routes'
import { jsonResponse, stubFetch } from '../../auth/pages/testHelpers'

afterEach(() => vi.unstubAllGlobals())

// Entra pelas rotas da aplicação: cobre a rota /resumo e a proteção de sessão.
function renderSummary() {
  const router = createMemoryRouter(routes, { initialEntries: ['/resumo'] })
  return render(<RouterProvider router={router} />)
}

const session = () => jsonResponse(200, { data: { id: 'u1', email: 'a@b.com', role: 'CUSTOMER' } })
const summary = (data: unknown) => jsonResponse(200, { data })

const filled = {
  month: '2026-12',
  totalCents: 123456,
  cashDiscountCents: -500,
  categories: [
    { name: 'Carnes', subtotalCents: 80000 },
    { name: 'Limpeza', subtotalCents: 44000 },
  ],
  stores: [
    { name: 'Mercado Central', subtotalCents: 70000 },
    { name: null, subtotalCents: 53956 },
  ],
}

function section(name: string) {
  return screen.getByRole('region', { name })
}

describe('Resumo do mês (/resumo)', () => {
  it('mostra o mês por extenso, o total e as duas listas com subtotais', async () => {
    const fetchMock = stubFetch(session(), summary(filled))
    renderSummary()

    expect(
      await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('summary-total')).toHaveTextContent(/R\$\s1\.234,56/)

    const categories = within(section('Por categoria')).getAllByRole('listitem')
    expect(categories[0]).toHaveTextContent('Carnes')
    expect(categories[0]).toHaveTextContent(/R\$\s800,00/)
    expect(categories[1]).toHaveTextContent('Limpeza')
    expect(categories[1]).toHaveTextContent(/R\$\s440,00/)

    const stores = within(section('Por loja')).getAllByRole('listitem')
    expect(stores[0]).toHaveTextContent('Mercado Central')
    expect(stores[0]).toHaveTextContent(/R\$\s700,00/)

    expect(fetchMock.mock.calls[1][0]).toMatch(/\/summary$/)
  })

  it('escreve "Sem loja informada" para a loja sem nome', async () => {
    stubFetch(session(), summary(filled))
    renderSummary()

    await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' })
    const stores = within(section('Por loja')).getAllByRole('listitem')
    expect(stores[1]).toHaveTextContent('Sem loja informada')
    expect(stores[1]).toHaveTextContent(/R\$\s539,56/)
  })

  it('põe "Desconto de caixa", negativo, por último nas duas listas', async () => {
    stubFetch(session(), summary(filled))
    renderSummary()

    await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' })
    for (const name of ['Por categoria', 'Por loja']) {
      const items = within(section(name)).getAllByRole('listitem')
      expect(items).toHaveLength(3)
      const last = items[items.length - 1]
      expect(last).toHaveTextContent('Desconto de caixa')
      expect(last).toHaveTextContent(/-R\$\s5,00/)
    }
  })

  it('sem desconto de caixa não mostra a linha', async () => {
    stubFetch(session(), summary({ ...filled, cashDiscountCents: 0 }))
    renderSummary()

    await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' })
    expect(screen.queryByText('Desconto de caixa')).not.toBeInTheDocument()
    expect(within(section('Por categoria')).getAllByRole('listitem')).toHaveLength(2)
  })

  it('sem compras mostra o estado vazio, sem listas', async () => {
    stubFetch(
      session(),
      summary({ month: '2026-12', totalCents: 0, cashDiscountCents: 0, categories: [], stores: [] }),
    )
    renderSummary()

    expect(await screen.findByText('Nenhuma compra registrada neste mês.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Por categoria' })).not.toBeInTheDocument()
  })

  it('mostra "Carregando…" enquanto busca', async () => {
    stubFetch(session(), new Promise(() => {}) as unknown as Response)
    renderSummary()

    // A guarda de sessão também mostra "Carregando…"; o título só existe na tela do resumo.
    expect(await screen.findByRole('heading', { name: 'Resumo do mês' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Carregando…')
    expect(screen.queryByTestId('summary-total')).not.toBeInTheDocument()
  })

  it('na falha mostra uma mensagem e nenhum total', async () => {
    stubFetch(session(), jsonResponse(500, { message: 'Erro interno.' }))
    renderSummary()

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno.')
    expect(screen.queryByTestId('summary-total')).not.toBeInTheDocument()
  })

  it('leva ao login quem não tem sessão, sem buscar o resumo', async () => {
    const fetchMock = stubFetch(jsonResponse(401, { message: 'Não autenticado.' }))
    renderSummary()

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
