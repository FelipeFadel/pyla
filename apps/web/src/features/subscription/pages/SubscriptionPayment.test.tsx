import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '../../auth/pages/testHelpers'
import { renderSubscriptionPage } from './renderSubscriptionPage'
import { ACCOUNT_EMAIL, PUBLIC_KEY, stubSubscriptionFetch } from './stubSubscriptionFetch'

const brick = vi.hoisted(() => ({
  initMercadoPago: vi.fn(),
  // O initialization que o Brick recebeu na última renderização.
  initialization: undefined as { amount: number; payer?: { email?: string } } | undefined,
  // Resultado da última chamada do onSubmit: 'resolvida' ou a mensagem da rejeição.
  resultado: undefined as string | undefined,
  // O que o Brick entrega no onSubmit (o valor da transação nunca é repassado pelo Pyla).
  formData: {
    token: 'tok-123',
    payment_method_id: 'visa',
    issuer_id: 24 as number | undefined,
    transaction_amount: 1,
    payer: { email: 'ana@exemplo.com', identification: { type: 'CPF', number: '12345678909' } },
  },
}))

// O Brick oficial é trocado por um falso com um gatilho que chama o onSubmit.
vi.mock('@mercadopago/sdk-react', () => ({
  initMercadoPago: brick.initMercadoPago,
  CardPayment: (props: {
    initialization: { amount: number; payer?: { email?: string } }
    onSubmit: (f: unknown, a: unknown) => Promise<void>
  }) => {
    brick.initialization = props.initialization
    return (
      <button
        type="button"
        data-testid="card-brick"
        onClick={() => {
          brick.resultado = undefined
          props.onSubmit(brick.formData, { bin: '450995' }).then(
            () => (brick.resultado = 'resolvida'),
            (e: Error) => (brick.resultado = e.message),
          )
        }}
      >
        Pagar com cartão
      </button>
    )
  },
}))

afterEach(() => {
  vi.unstubAllGlobals()
  brick.initialization = undefined
  brick.resultado = undefined
  brick.formData.issuer_id = 24
})

const FRASES_PROIBIDAS = [
  'Cobrança mensal recorrente',
  'Cancele quando quiser',
  'Sem fidelidade',
  'interrompa',
  'Alertas de menor preço',
  'Suporte prioritário',
]

function semFrasesProibidas() {
  for (const frase of FRASES_PROIBIDAS) {
    expect(document.body.textContent?.toLowerCase()).not.toContain(frase.toLowerCase())
  }
}

const premium = { id: 'p1', name: 'Premium', price: 9.9 }
const plans = () => jsonResponse(200, { data: [premium] })

function order(id = 'o1') {
  return jsonResponse(201, {
    data: {
      id,
      planId: 'p1',
      priceCents: 990,
      status: 'PENDING',
      expiresAt: '2026-01-02T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  })
}

function payment(orderStatus: string) {
  return jsonResponse(201, { data: { orderId: 'o1', orderStatus, paymentStatus: 'approved' } })
}

const gatewayDown = () =>
  jsonResponse(502, {
    message: 'Não foi possível falar com o gateway de pagamento. Tente novamente em instantes.',
  })

async function abrirFormulario() {
  await userEvent.click(await screen.findByRole('button', { name: 'Assinar Premium' }))
  await screen.findByTestId('card-brick')
}

async function pagar() {
  await userEvent.click(screen.getByTestId('card-brick'))
}

describe('SubscriptionPage: pagamento', () => {
  it('envia o token e a identificação do pagador, sem e-mail e sem nenhum valor', async () => {
    const fetchMock = stubSubscriptionFetch(plans(), order(), payment('PENDING'))
    renderSubscriptionPage()
    await abrirFormulario()
    await pagar()

    await screen.findByText('Estamos confirmando seu pagamento')
    const [url, init] = fetchMock.mock.calls[2]
    expect(url).toContain('/subscription-orders/o1/payments')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({
      token: 'tok-123',
      paymentMethodId: 'visa',
      issuerId: '24',
      payer: { identification: { type: 'CPF', number: '12345678909' } },
    })
    expect(init.body).not.toContain('email')
    expect(init.body).not.toMatch(/amount|valor|price/i)
    await waitFor(() => expect(brick.resultado).toBe('resolvida'))
  })

  it('omite issuerId quando o Brick não o entrega', async () => {
    const fetchMock = stubSubscriptionFetch(plans(), order(), payment('PENDING'))
    brick.formData.issuer_id = undefined
    renderSubscriptionPage()
    await abrirFormulario()
    await pagar()

    await screen.findByText('Estamos confirmando seu pagamento')
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).not.toHaveProperty('issuerId')
  })

  it('PENDING: esconde o formulário e mostra "Estamos confirmando seu pagamento" sem prometer premium', async () => {
    stubSubscriptionFetch(plans(), order(), payment('PENDING'))
    renderSubscriptionPage()
    await abrirFormulario()
    await pagar()

    expect(await screen.findByRole('status')).toHaveTextContent('Estamos confirmando seu pagamento')
    expect(screen.getByRole('status')).toHaveTextContent(/Mercado Pago confirmar/)
    expect(screen.queryByTestId('card-brick')).not.toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/aprovado|você é premium|já é premium/i)
    semFrasesProibidas()
  })

  it('REFUSED: avisa a recusa e "Tentar de novo" cria um pedido novo com o formulário', async () => {
    const fetchMock = stubSubscriptionFetch(
      plans(),
      order('o1'),
      payment('REFUSED'),
      order('o2'),
      payment('PENDING'),
    )
    renderSubscriptionPage()
    await abrirFormulario()
    await pagar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Pagamento recusado')
    expect(screen.getByRole('alert')).toHaveTextContent('plano gratuito')
    expect(screen.queryByTestId('card-brick')).not.toBeInTheDocument()
    semFrasesProibidas()

    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await screen.findByTestId('card-brick')
    const [url, init] = fetchMock.mock.calls[3]
    expect(url).toMatch(/\/subscription-orders$/)
    expect(JSON.parse(init.body)).toEqual({ planId: 'p1' })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await pagar()
    await screen.findByText('Estamos confirmando seu pagamento')
    expect(fetchMock.mock.calls[4][0]).toContain('/subscription-orders/o2/payments')
  })

  it('502: mostra a mensagem, mantém o formulário, rejeita o onSubmit e permite nova tentativa', async () => {
    stubSubscriptionFetch(plans(), order(), gatewayDown(), payment('PENDING'))
    renderSubscriptionPage()
    await abrirFormulario()
    await pagar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível falar com o gateway')
    expect(screen.getByTestId('card-brick')).toBeInTheDocument()
    await waitFor(() => expect(brick.resultado).toMatch(/gateway de pagamento/))
    semFrasesProibidas()

    await pagar()
    await screen.findByText('Estamos confirmando seu pagamento')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('falha de rede: mostra a mensagem e mantém o formulário', async () => {
    stubSubscriptionFetch(plans(), order(), new TypeError('offline'))
    renderSubscriptionPage()
    await abrirFormulario()
    await pagar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conectar')
    expect(screen.getByTestId('card-brick')).toBeInTheDocument()
    await waitFor(() => expect(brick.resultado).toMatch(/conectar/))
  })

  it('409: mostra a mensagem e "Começar de novo" volta à lista de planos', async () => {
    stubSubscriptionFetch(
      plans(),
      order(),
      jsonResponse(409, { message: 'Este pedido já tem um pagamento em andamento.' }),
    )
    renderSubscriptionPage()
    await abrirFormulario()
    await pagar()

    expect(await screen.findByRole('alert')).toHaveTextContent('já tem um pagamento em andamento')
    expect(screen.queryByTestId('card-brick')).not.toBeInTheDocument()
    semFrasesProibidas()

    await userEvent.click(screen.getByRole('button', { name: 'Começar de novo' }))
    expect(await screen.findByRole('button', { name: 'Assinar Premium' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('404: oferece "Começar de novo"', async () => {
    stubSubscriptionFetch(plans(), order(), jsonResponse(404, { message: 'Pedido não encontrado.' }))
    renderSubscriptionPage()
    await abrirFormulario()
    await pagar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Pedido não encontrado.')
    expect(screen.getByRole('button', { name: 'Começar de novo' })).toBeInTheDocument()
  })
})

describe('SubscriptionPage: confirmação sozinha do pagamento', () => {
  const assign = vi.fn()

  function pedido(status: string) {
    return jsonResponse(200, {
      data: {
        id: 'o1',
        planId: 'p1',
        priceCents: 990,
        status,
        expiresAt: '2026-01-02T00:00:00.000Z',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    })
  }

  // Abre o formulário com relógio real e paga com o relógio falso, para o ciclo de 3 s ser nosso.
  async function pagarComRelogioFalso(fetchMock: ReturnType<typeof stubSubscriptionFetch>) {
    renderSubscriptionPage()
    await abrirFormulario()
    vi.useFakeTimers()
    fireEvent.click(screen.getByTestId('card-brick'))
    await avancar(0)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  }

  async function avancar(ms: number) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms)
    })
  }

  beforeEach(() => {
    assign.mockReset()
    vi.stubGlobal('location', { assign })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('PENDING: mostra "Estamos confirmando seu pagamento" e consulta o pedido a cada 3 s', async () => {
    const fetchMock = stubSubscriptionFetch(
      plans(),
      order(),
      payment('PENDING'),
      pedido('PENDING'),
      pedido('PENDING'),
    )
    await pagarComRelogioFalso(fetchMock)

    expect(screen.getByRole('status')).toHaveTextContent('Estamos confirmando seu pagamento')
    await avancar(2900)
    expect(fetchMock).toHaveBeenCalledTimes(3)

    await avancar(100)
    expect(fetchMock).toHaveBeenCalledTimes(4)
    const [url, init] = fetchMock.mock.calls[3]
    expect(url).toMatch(/\/subscription-orders\/o1$/)
    expect(init.method).toBe('GET')

    await avancar(3000)
    expect(fetchMock).toHaveBeenCalledTimes(5)
    semFrasesProibidas()
  })

  it('PAID: mostra "Premium ativo" sem recarregar e para de consultar', async () => {
    const fetchMock = stubSubscriptionFetch(plans(), order(), payment('PENDING'), pedido('PAID'))
    await pagarComRelogioFalso(fetchMock)

    await avancar(3000)
    expect(screen.getByRole('status')).toHaveTextContent('Premium ativo')
    expect(screen.queryByText('Estamos confirmando seu pagamento')).not.toBeInTheDocument()
    expect(screen.queryByTestId('card-brick')).not.toBeInTheDocument()

    await avancar(15000)
    expect(fetchMock).toHaveBeenCalledTimes(4)
    semFrasesProibidas()
  })

  it('REFUSED: mostra a recusa com "Tentar de novo" e para de consultar', async () => {
    const fetchMock = stubSubscriptionFetch(plans(), order(), payment('PENDING'), pedido('REFUSED'))
    await pagarComRelogioFalso(fetchMock)

    await avancar(3000)
    expect(screen.getByRole('alert')).toHaveTextContent('Pagamento recusado')
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()

    await avancar(15000)
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('erro de rede e 5xx na consulta não derrubam a tela: a próxima consulta resolve', async () => {
    const fetchMock = stubSubscriptionFetch(
      plans(),
      order(),
      payment('PENDING'),
      new TypeError('offline'),
      jsonResponse(502, { message: 'fora do ar' }),
      pedido('PAID'),
    )
    await pagarComRelogioFalso(fetchMock)

    await avancar(3000)
    await avancar(3000)
    expect(fetchMock).toHaveBeenCalledTimes(5)
    expect(screen.getByRole('status')).toHaveTextContent('Estamos confirmando seu pagamento')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await avancar(3000)
    expect(screen.getByRole('status')).toHaveTextContent('Premium ativo')
  })

  it('401 na consulta leva ao login e para de consultar', async () => {
    const fetchMock = stubSubscriptionFetch(
      plans(),
      order(),
      payment('PENDING'),
      jsonResponse(401, { message: 'Sessão inválida' }),
    )
    await pagarComRelogioFalso(fetchMock)

    await avancar(3000)
    expect(assign).toHaveBeenCalledWith('/login')

    await avancar(9000)
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })
})

describe('Configuração do Mercado Pago', () => {
  it('inicia o Brick com a Public Key de GET /payment-config e o e-mail da conta', async () => {
    const fetchMock = stubSubscriptionFetch(plans(), order())
    fetchMock.config.mockImplementation(() => jsonResponse(200, { data: { publicKey: 'TEST-chave-da-api' } }))
    brick.initMercadoPago.mockClear()
    renderSubscriptionPage()
    await abrirFormulario()

    const urls = fetchMock.router.mock.calls.map(([url]) => url as string)
    expect(urls.some((url) => url.endsWith('/payment-config'))).toBe(true)
    expect(brick.initMercadoPago).toHaveBeenCalledWith('TEST-chave-da-api', { locale: 'pt-BR' })
    expect(brick.initialization?.payer?.email).toBe(ACCOUNT_EMAIL)
    expect(PUBLIC_KEY).not.toBe('TEST-chave-da-api')
  })

  it('falha ao carregar a configuração: mostra erro acessível e não monta o Brick', async () => {
    const fetchMock = stubSubscriptionFetch(plans(), order())
    fetchMock.config.mockImplementation(() => jsonResponse(500, { message: 'Erro interno.' }))
    renderSubscriptionPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Assinar Premium' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno.')
    expect(screen.queryByTestId('card-brick')).not.toBeInTheDocument()
  })

  it('falha na configuração: "Tentar de novo" busca de novo e monta o Brick com a chave', async () => {
    const fetchMock = stubSubscriptionFetch(plans(), order())
    fetchMock.config.mockImplementationOnce(() => jsonResponse(500, { message: 'Erro interno.' }))
    brick.initMercadoPago.mockClear()
    renderSubscriptionPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Assinar Premium' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno.')

    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByTestId('card-brick')).toBeInTheDocument()
    expect(fetchMock.config).toHaveBeenCalledTimes(2)
    expect(brick.initMercadoPago).toHaveBeenCalledWith(PUBLIC_KEY, { locale: 'pt-BR' })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('nenhum arquivo do front menciona o Access Token, o segredo do webhook nem a chave do front', () => {
    const segredos = ['PAGAMENTO_ACCESS' + '_TOKEN', 'PAGAMENTO_WEBHOOK' + '_SECRET', 'VITE_MP_PUBLIC' + '_KEY']
    const arquivos = import.meta.glob('/src/**/*.{ts,tsx}', {
      query: '?raw',
      eager: true,
      import: 'default',
    }) as Record<string, string>

    const candidatos = Object.entries(arquivos).filter(
      ([caminho]) => !caminho.endsWith('SubscriptionPayment.test.tsx'),
    )
    expect(candidatos.length).toBeGreaterThan(10)
    const achados = candidatos
      .filter(([, texto]) => segredos.some((segredo) => texto.includes(segredo)))
      .map(([c]) => c)
    expect(achados).toEqual([])
  })
})
