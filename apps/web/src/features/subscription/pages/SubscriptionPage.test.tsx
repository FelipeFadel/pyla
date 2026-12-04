import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, stubFetch } from '../../auth/pages/testHelpers'
import { renderSubscriptionPage } from './renderSubscriptionPage'
import { stubSubscriptionFetch } from './stubSubscriptionFetch'

// O Brick oficial é trocado por um falso: nenhum teste toca o Mercado Pago.
vi.mock('@mercadopago/sdk-react', () => ({
  initMercadoPago: vi.fn(),
  CardPayment: () => <div data-testid="card-brick" />,
}))

afterEach(() => vi.unstubAllGlobals())

const FRASES_PROIBIDAS = [
  'Cobrança mensal recorrente',
  'Cancele quando quiser',
  'Sem fidelidade',
  'interrompa',
  'Alertas de menor preço',
  'Suporte prioritário',
]

function plans(...items: Array<{ id: string; name: string; price: number }>) {
  return jsonResponse(200, { data: items })
}

const premium = { id: 'p1', name: 'Premium', price: 9.9 }

function order(status = 'PENDING') {
  return {
    data: {
      id: 'o1',
      planId: 'p1',
      priceCents: 990,
      status,
      expiresAt: '2026-01-02T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  }
}

function semFrasesProibidas() {
  for (const frase of FRASES_PROIBIDAS) {
    expect(document.body.textContent?.toLowerCase()).not.toContain(frase.toLowerCase())
  }
}

describe('SubscriptionPage', () => {
  it('anuncia o carregamento', () => {
    stubFetch(plans(premium))
    renderSubscriptionPage()

    expect(screen.getByRole('status')).toHaveTextContent('Carregando')
  })

  it('lista os planos com nome, preço e os quatro benefícios', async () => {
    const fetchMock = stubFetch(plans(premium, { id: 'p2', name: 'Anual', price: 99 }))
    renderSubscriptionPage()

    expect(await screen.findByRole('heading', { name: 'Assinatura Premium' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Premium' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Anual' })).toBeInTheDocument()
    expect(screen.getByText(/R\$\s9,90 \/ mês/)).toBeInTheDocument()
    expect(screen.getByText(/R\$\s99,00 \/ mês/)).toBeInTheDocument()
    expect(screen.getAllByText('Histórico completo de preços')).toHaveLength(2)
    expect(screen.getAllByText('Evolução do gasto')).toHaveLength(2)
    expect(screen.getAllByText('Comparação entre lojas')).toHaveLength(2)
    expect(screen.getAllByText('Exportação')).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: /Assinar/ })).toHaveLength(2)
    expect(fetchMock.mock.calls[0][0]).toContain('/plans/available')
    semFrasesProibidas()
  })

  it('mostra o estado vazio', async () => {
    stubFetch(plans())
    renderSubscriptionPage()

    expect(await screen.findByText('Nenhum plano disponível no momento.')).toBeInTheDocument()
    semFrasesProibidas()
  })

  it('mostra o erro ao carregar e permite tentar de novo', async () => {
    stubFetch(jsonResponse(500, { message: 'Erro interno.' }), plans(premium))
    renderSubscriptionPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno.')
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByRole('heading', { name: 'Premium' })).toBeInTheDocument()
    semFrasesProibidas()
  })

  it('cria o pedido com o planId e mostra o formulário de cartão', async () => {
    const fetchMock = stubSubscriptionFetch(plans(premium), jsonResponse(201, order()))
    renderSubscriptionPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Assinar Premium' }))

    expect(await screen.findByTestId('card-brick')).toBeInTheDocument()
    const [url, init] = fetchMock.mock.calls[1]
    expect(url).toContain('/subscription-orders')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ planId: 'p1' })
    expect(screen.queryByRole('button', { name: 'Assinar Premium' })).not.toBeInTheDocument()
    semFrasesProibidas()
  })

  it('mostra o formulário também quando o pedido pendente já existia (200)', async () => {
    stubSubscriptionFetch(plans(premium), jsonResponse(200, order()))
    renderSubscriptionPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Assinar Premium' }))

    expect(await screen.findByTestId('card-brick')).toBeInTheDocument()
  })

  it('desabilita o botão enquanto cria o pedido', async () => {
    let resolver!: (r: Response) => void
    const pendente = new Promise<Response>((r) => (resolver = r))
    const fetchMock = stubSubscriptionFetch(plans(premium))
    fetchMock.mockReturnValueOnce(pendente)
    renderSubscriptionPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Assinar Premium' }))
    expect(screen.getByRole('button', { name: 'Assinar Premium' })).toBeDisabled()

    resolver(jsonResponse(201, order()))
    expect(await screen.findByTestId('card-brick')).toBeInTheDocument()
  })

  it('avisa que a assinatura já está ativa (409), sem formulário', async () => {
    stubFetch(plans(premium), jsonResponse(409, { message: 'Sua assinatura já está ativa.' }))
    renderSubscriptionPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Assinar Premium' }))

    expect(await screen.findByText('Já ativo')).toBeInTheDocument()
    expect(screen.getByText('Sua assinatura já está ativa.')).toBeInTheDocument()
    expect(screen.queryByTestId('card-brick')).not.toBeInTheDocument()
    semFrasesProibidas()
  })

  it('mostra erro genérico ao criar o pedido e permite tentar de novo', async () => {
    stubSubscriptionFetch(
      plans(premium),
      jsonResponse(500, { message: 'Erro interno.' }),
      jsonResponse(201, order()),
    )
    renderSubscriptionPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Assinar Premium' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno.')
    expect(screen.queryByTestId('card-brick')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Assinar Premium' }))
    await waitFor(() => expect(screen.getByTestId('card-brick')).toBeInTheDocument())
    semFrasesProibidas()
  })
})
