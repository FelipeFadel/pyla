import type { ConfigService } from '@nestjs/config';
import { GatewayUnavailableError, type CardPaymentInput } from './payment-gateway.js';
import { MercadoPagoGateway } from './mercado-pago.gateway.js';

const TOKEN = 'TEST-segredo-do-mercado-pago';

const input: CardPaymentInput = {
  amountCents: 1990,
  token: 'card-token',
  paymentMethodId: 'visa',
  issuerId: '24',
  payer: {
    email: 'aluno@example.com',
    identification: { type: 'CPF', number: '12345678909' },
  },
  orderId: 'order-1',
  description: 'Assinatura Premium',
  idempotencyKey: 'idem-1',
};

function criarGateway() {
  const config = {
    getOrThrow: (name: string) => {
      if (name !== 'MP_ACCESS_TOKEN') throw new Error('variável inesperada');
      return TOKEN;
    },
  } as unknown as ConfigService;
  return new MercadoPagoGateway(config);
}

function resposta(status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), { status });
}

describe('MercadoPagoGateway', () => {
  const fetchFalso = vi.fn();

  beforeEach(() => {
    fetchFalso.mockReset();
    vi.stubGlobal('fetch', fetchFalso);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('envia o pagamento com cabeçalhos e corpo corretos', async () => {
    fetchFalso.mockResolvedValue(
      resposta(201, { id: 123, status: 'approved', status_detail: 'accredited' }),
    );

    await criarGateway().createCardPayment(input);

    const [url, init] = fetchFalso.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.mercadopago.com/v1/payments');
    expect(init.method).toBe('POST');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(headers['X-Idempotency-Key']).toBe('idem-1');
    expect(headers['Content-Type']).toBe('application/json');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(init.body as string)).toEqual({
      transaction_amount: 19.9,
      token: 'card-token',
      description: 'Assinatura Premium',
      installments: 1,
      payment_method_id: 'visa',
      issuer_id: '24',
      payer: {
        email: 'aluno@example.com',
        identification: { type: 'CPF', number: '12345678909' },
      },
      external_reference: 'order-1',
    });
  });

  it('omite issuer_id quando não vem', async () => {
    fetchFalso.mockResolvedValue(resposta(201, { id: 1, status: 'approved' }));

    await criarGateway().createCardPayment({ ...input, issuerId: undefined });

    const init = fetchFalso.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(init.body as string)).not.toHaveProperty('issuer_id');
  });

  it('converte a resposta para o formato da porta', async () => {
    fetchFalso.mockResolvedValue(
      resposta(201, { id: 987654, status: 'rejected', status_detail: 'cc_rejected_other_reason' }),
    );

    await expect(criarGateway().createCardPayment(input)).resolves.toEqual({
      gatewayPaymentId: '987654',
      status: 'rejected',
      statusDetail: 'cc_rejected_other_reason',
    });
  });

  it('lança GatewayUnavailableError em 5xx', async () => {
    fetchFalso.mockResolvedValue(resposta(503, { message: 'fora' }));
    await expect(criarGateway().createCardPayment(input)).rejects.toBeInstanceOf(
      GatewayUnavailableError,
    );
  });

  it('lança GatewayUnavailableError em 4xx inesperado', async () => {
    fetchFalso.mockResolvedValue(resposta(400, { message: 'ruim' }));
    await expect(criarGateway().createCardPayment(input)).rejects.toBeInstanceOf(
      GatewayUnavailableError,
    );
  });

  it('lança GatewayUnavailableError em erro de rede', async () => {
    fetchFalso.mockRejectedValue(new TypeError('fetch failed'));
    await expect(criarGateway().createCardPayment(input)).rejects.toBeInstanceOf(
      GatewayUnavailableError,
    );
  });

  it('lança GatewayUnavailableError em timeout', async () => {
    fetchFalso.mockRejectedValue(new DOMException('timeout', 'TimeoutError'));
    await expect(criarGateway().createCardPayment(input)).rejects.toBeInstanceOf(
      GatewayUnavailableError,
    );
  });

  it('não vaza o token na mensagem nem no objeto do erro', async () => {
    fetchFalso.mockRejectedValue(new Error(`falha com Bearer ${TOKEN}`));

    const erro = await criarGateway()
      .createCardPayment(input)
      .catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(GatewayUnavailableError);
    const e = erro as GatewayUnavailableError;
    expect(e.message).not.toContain(TOKEN);
    expect(JSON.stringify(e, Object.getOwnPropertyNames(e))).not.toContain(TOKEN);
  });

  it('não vaza o token quando o gateway responde erro', async () => {
    fetchFalso.mockResolvedValue(resposta(500, { echo: `Bearer ${TOKEN}` }));

    const erro = await criarGateway()
      .createCardPayment(input)
      .catch((e: unknown) => e);

    const e = erro as GatewayUnavailableError;
    expect(e).toBeInstanceOf(GatewayUnavailableError);
    expect(JSON.stringify(e, Object.getOwnPropertyNames(e))).not.toContain(TOKEN);
  });
});
