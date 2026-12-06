import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

  describe('falha de carregamento', () => {
    const networkMessage =
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente de novo.'
    const serverMessage = 'Não foi possível carregar o resumo. Tente de novo.'

    function expectNothingShown() {
      expect(screen.queryByTestId('summary-total')).not.toBeInTheDocument()
      expect(screen.queryByRole('list')).not.toBeInTheDocument()
      expect(screen.queryByRole('region')).not.toBeInTheDocument()
    }

    it('rede caída: mensagem clara, "Tentar de novo", sem total nem listas', async () => {
      stubFetch(session(), new TypeError('Failed to fetch'))
      renderSummary()

      expect(await screen.findByRole('alert')).toHaveTextContent(networkMessage)
      expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
      expectNothingShown()
    })

    it('erro 500: mensagem clara, "Tentar de novo", sem total nem listas', async () => {
      stubFetch(session(), jsonResponse(500, { message: 'Erro interno.' }))
      renderSummary()

      expect(await screen.findByRole('alert')).toHaveTextContent(serverMessage)
      expect(screen.queryByText('Erro interno.')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
      expectNothingShown()
    })

    it('tentar de novo com sucesso mostra o resumo e some a mensagem', async () => {
      stubFetch(session(), jsonResponse(500, {}), summary(filled))
      renderSummary()
      await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }))

      expect(await screen.findByTestId('summary-total')).toHaveTextContent(/R\$\s1\.234,56/)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument()
    })

    it('enquanto refaz mostra "Carregando…" e some a mensagem', async () => {
      stubFetch(session(), jsonResponse(500, {}), new Promise(() => {}) as unknown as Response)
      renderSummary()
      await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }))

      expect(await screen.findByRole('status')).toHaveTextContent('Carregando…')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('tentar de novo e falhar de novo volta a mensagem', async () => {
      stubFetch(session(), jsonResponse(500, {}), new TypeError('Failed to fetch'))
      renderSummary()
      await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(networkMessage)
      expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
      expectNothingShown()
    })

    it('repete a busca do mês exibido, não a do mês corrente', async () => {
      const fetchMock = stubFetch(
        session(),
        summary(filled),
        jsonResponse(500, {}),
        summary({ ...filled, month: '2026-11', totalCents: 99900 }),
      )
      renderSummary()
      await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' })
      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))
      await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }))

      expect(await screen.findByTestId('summary-total')).toHaveTextContent(/R\$\s999,00/)
      expect(fetchMock.mock.calls[2][0]).toMatch(/\/summary\?month=2026-11$/)
      expect(fetchMock.mock.calls[3][0]).toMatch(/\/summary\?month=2026-11$/)
    })

    it('as setas continuam funcionando durante o erro', async () => {
      stubFetch(session(), summary(filled), jsonResponse(500, {}), summary(filled))
      renderSummary()
      await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' })
      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))
      await screen.findByRole('alert')

      await userEvent.click(screen.getByRole('button', { name: 'Próximo mês' }))

      expect(await screen.findByTestId('summary-total')).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('o convite ao premium (403) não tem "Tentar de novo"', async () => {
      stubFetch(
        session(),
        summary(filled),
        jsonResponse(403, { message: 'O resumo de meses anteriores é do plano premium.' }),
      )
      renderSummary()
      await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' })
      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))

      expect(await screen.findByRole('link', { name: 'Assinar o premium' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument()
    })
  })

  describe('navegação entre meses', () => {
    const empty = (month: string) => ({
      month,
      totalCents: 0,
      cashDiscountCents: 0,
      categories: [],
      stores: [],
    })
    const invite = () =>
      jsonResponse(403, {
        message: 'O resumo de meses anteriores é do plano premium. Assine para ver o histórico.',
      })

    it('premium: ‹ mostra o resumo do mês anterior, pedindo ?month= dele', async () => {
      const fetchMock = stubFetch(
        session(),
        summary(filled),
        summary({ ...filled, month: '2026-11', totalCents: 99900 }),
      )
      renderSummary()
      await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' })

      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))

      expect(
        await screen.findByRole('heading', { name: 'Resumo de novembro de 2026' }),
      ).toBeInTheDocument()
      expect(await screen.findByTestId('summary-total')).toHaveTextContent(/R\$\s999,00/)
      expect(fetchMock.mock.calls[2][0]).toMatch(/\/summary\?month=2026-11$/)
    })

    it('gratuito: ‹ mostra o convite com link para /assinatura e nenhum dado', async () => {
      stubFetch(session(), summary(filled), invite())
      renderSummary()
      await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' })

      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))

      expect(await screen.findByText(/do plano premium/)).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Assinar o premium' })).toHaveAttribute(
        'href',
        '/assinatura',
      )
      expect(screen.getByRole('heading', { name: 'Resumo de novembro de 2026' })).toBeInTheDocument()
      expect(screen.queryByTestId('summary-total')).not.toBeInTheDocument()
      expect(screen.queryByRole('list')).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('gratuito: depois do convite, › volta a mostrar o mês corrente', async () => {
      stubFetch(session(), summary(filled), invite(), summary(filled))
      renderSummary()
      await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' })
      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))
      await screen.findByRole('link', { name: 'Assinar o premium' })

      await userEvent.click(screen.getByRole('button', { name: 'Próximo mês' }))

      expect(await screen.findByTestId('summary-total')).toHaveTextContent(/R\$\s1\.234,56/)
      expect(screen.queryByRole('link', { name: 'Assinar o premium' })).not.toBeInTheDocument()
    })

    it('› fica desabilitada no mês corrente e habilitada em mês anterior', async () => {
      stubFetch(session(), summary(filled), summary(empty('2026-11')))
      renderSummary()
      await screen.findByRole('heading', { name: 'Resumo de dezembro de 2026' })
      expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeDisabled()

      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))

      await screen.findByRole('heading', { name: 'Resumo de novembro de 2026' })
      expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeEnabled()
    })

    it('‹ ‹ pede os meses certos, atravessando a virada de ano', async () => {
      const fetchMock = stubFetch(
        session(),
        summary(empty('2026-01')),
        summary(empty('2025-12')),
        summary(empty('2025-11')),
      )
      renderSummary()
      await screen.findByRole('heading', { name: 'Resumo de janeiro de 2026' })

      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))
      await screen.findByRole('heading', { name: 'Resumo de dezembro de 2025' })
      await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))
      await screen.findByRole('heading', { name: 'Resumo de novembro de 2025' })

      expect(fetchMock.mock.calls[2][0]).toMatch(/\/summary\?month=2025-12$/)
      expect(fetchMock.mock.calls[3][0]).toMatch(/\/summary\?month=2025-11$/)
    })
  })

  it('leva ao login quem não tem sessão, sem buscar o resumo', async () => {
    const fetchMock = stubFetch(jsonResponse(401, { message: 'Não autenticado.' }))
    renderSummary()

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
