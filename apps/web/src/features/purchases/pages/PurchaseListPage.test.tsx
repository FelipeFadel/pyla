import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../../app/routes'
import { jsonResponse, stubFetch } from '../../auth/pages/testHelpers'

afterEach(() => vi.unstubAllGlobals())

// Entra pelas rotas da aplicação: cobre a rota /compras e a proteção de sessão.
function renderList() {
  const router = createMemoryRouter(routes, { initialEntries: ['/compras'] })
  return render(<RouterProvider router={router} />)
}

const session = () => jsonResponse(200, { data: { id: 'u1', email: 'a@b.com', role: 'CUSTOMER' } })

// Fora da ordem de data de propósito: quem ordena é a API, a tela não reordena.
const purchases = [
  {
    id: 'p2',
    date: '2026-10-02',
    store: { id: 's1', name: 'Mercado Central' },
    totalCents: 123456,
    itemsCount: 3,
  },
  { id: 'p1', date: '2026-11-24', store: null, totalCents: 850, itemsCount: 1 },
]

const list = (data: unknown) => jsonResponse(200, { data })

describe('Minhas compras (/compras)', () => {
  it('mostra as compras na ordem recebida, com data, loja, total e quantidade de itens', async () => {
    const fetchMock = stubFetch(session(), list(purchases))
    renderList()

    expect(await screen.findByRole('heading', { name: 'Minhas compras' })).toBeInTheDocument()
    const items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(2)

    expect(within(items[0]).getByText('Mercado Central')).toBeInTheDocument()
    expect(items[0]).toHaveTextContent('02/10/2026')
    expect(items[0]).toHaveTextContent(/R\$\s1\.234,56/)
    expect(items[0]).toHaveTextContent('3 itens')

    expect(within(items[1]).getByText('Sem loja informada')).toBeInTheDocument()
    expect(items[1]).toHaveTextContent('24/11/2026')
    expect(items[1]).toHaveTextContent(/R\$\s8,50/)
    expect(items[1]).toHaveTextContent(/1 item(?!s)/)

    expect(fetchMock.mock.calls[1][0]).toMatch(/\/purchases$/)
  })

  it('cada compra leva ao detalhe e há o caminho para registrar outra', async () => {
    stubFetch(session(), list(purchases))
    renderList()

    const items = await screen.findAllByRole('listitem')
    expect(within(items[0]).getByRole('link')).toHaveAttribute('href', '/compras/p2')
    expect(within(items[1]).getByRole('link')).toHaveAttribute('href', '/compras/p1')
    expect(screen.getByRole('link', { name: 'Nova compra' })).toHaveAttribute(
      'href',
      '/compras/nova',
    )
  })

  it('sem compras mostra o convite para registrar a primeira', async () => {
    stubFetch(session(), list([]))
    renderList()

    expect(await screen.findByText('Você ainda não registrou nenhuma compra.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Registrar a primeira compra' })).toHaveAttribute(
      'href',
      '/compras/nova',
    )
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })

  it('na falha mostra a mensagem e "Tentar de novo" busca outra vez', async () => {
    const user = userEvent.setup()
    stubFetch(session(), jsonResponse(500, { message: 'Erro interno.' }), list(purchases))
    renderList()

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno.')
    expect(
      screen.queryByText('Você ainda não registrou nenhuma compra.'),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByText('Mercado Central')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('leva ao login quem não tem sessão, sem buscar as compras', async () => {
    const fetchMock = stubFetch(jsonResponse(401, { message: 'Não autenticado.' }))
    renderList()

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
