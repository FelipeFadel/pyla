import type { ConfigService } from '@nestjs/config';
import {
  GatewayUnavailableError,
  PaymentNotFoundError,
  type CardPaymentInput,
} from './payment-gateway.js';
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
      if (name !== 'PAGAMENTO_ACCESS_TOKEN') throw new Error('variável inesperada');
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

  describe('motivo da falha do gateway (#52)', () => {
    const corpoDeErro = {
      message: 'internal_error',
      error: 'internal_server_error',
      status: 500,
      cause: [{ code: 2006, description: 'Card Token not found' }],
    };

    it('createCardPayment: o erro traz o status, a message e a cause do gateway', async () => {
      fetchFalso.mockResolvedValue(resposta(500, corpoDeErro));

      const erro = await criarGateway()
        .createCardPayment(input)
        .catch((e: unknown) => e);

      expect(erro).toBeInstanceOf(GatewayUnavailableError);
      const { message } = erro as GatewayUnavailableError;
      expect(message).toContain('500');
      expect(message).toContain('internal_error');
      expect(message).toContain('2006');
      expect(message).toContain('Card Token not found');
    });

    it('getPayment: o erro traz o status e a message do gateway', async () => {
      fetchFalso.mockResolvedValue(resposta(500, corpoDeErro));

      const erro = await criarGateway()
        .getPayment('123')
        .catch((e: unknown) => e);

      expect(erro).toBeInstanceOf(GatewayUnavailableError);
      const { message } = erro as GatewayUnavailableError;
      expect(message).toContain('500');
      expect(message).toContain('internal_error');
    });

    it('não repete o token quando o gateway o devolve na message', async () => {
      fetchFalso.mockResolvedValue(
        resposta(500, { message: `falha com Bearer ${TOKEN} e ${TOKEN}` }),
      );

      const erro = await criarGateway()
        .createCardPayment(input)
        .catch((e: unknown) => e);

      const e = erro as GatewayUnavailableError;
      expect(e.message).toContain('500');
      expect(e.message).not.toContain(TOKEN);
    });

    it('corpo que não é JSON mantém só o status', async () => {
      fetchFalso.mockResolvedValue(new Response('<html>erro</html>', { status: 500 }));

      const erro = await criarGateway()
        .createCardPayment(input)
        .catch((e: unknown) => e);

      expect(erro).toBeInstanceOf(GatewayUnavailableError);
      expect((erro as GatewayUnavailableError).message).toBe(
        'Gateway de pagamento respondeu 500',
      );
    });

    it('limita o tamanho do detalhe que vai para o log', async () => {
      fetchFalso.mockResolvedValue(resposta(500, { message: 'x'.repeat(5000) }));

      const erro = await criarGateway()
        .createCardPayment(input)
        .catch((e: unknown) => e);

      expect((erro as GatewayUnavailableError).message.length).toBeLessThan(500);
    });
  });

  describe('getPayment', () => {
    it('consulta GET /v1/payments/{id} com o token e converte a resposta', async () => {
      fetchFalso.mockResolvedValue(
        resposta(200, {
          id: 123,
          status: 'approved',
          status_detail: 'accredited',
          transaction_amount: 19.9,
          external_reference: 'order-1',
        }),
      );

      await expect(criarGateway().getPayment('123')).resolves.toEqual({
        gatewayPaymentId: '123',
        status: 'approved',
        statusDetail: 'accredited',
        amountCents: 1990,
        externalReference: 'order-1',
      });

      const [url, init] = fetchFalso.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('https://api.mercadopago.com/v1/payments/123');
      expect(init.method).toBe('GET');
      const headers = init.headers as Record<string, string>;
      expect(headers.Authorization).toBe(`Bearer ${TOKEN}`);
      expect(init.signal).toBeInstanceOf(AbortSignal);
    });

    it.each([
      [19.9, 1990],
      [0.29, 29],
      [1.15, 115],
      [100, 10000],
    ])('converte %s reais para %s centavos sem erro de ponto flutuante', async (reais, centavos) => {
      fetchFalso.mockResolvedValue(
        resposta(200, { id: 1, status: 'approved', transaction_amount: reais }),
      );

      const pagamento = await criarGateway().getPayment('1');

      expect(pagamento.amountCents).toBe(centavos);
    });

    it('external_reference ausente vira undefined', async () => {
      fetchFalso.mockResolvedValue(
        resposta(200, { id: 1, status: 'pending', transaction_amount: 10 }),
      );

      const pagamento = await criarGateway().getPayment('1');

      expect(pagamento.externalReference).toBeUndefined();
    });

    it('devolve a data de aprovação informada em date_approved', async () => {
      fetchFalso.mockResolvedValue(
        resposta(200, {
          id: 1,
          status: 'approved',
          transaction_amount: 10,
          date_approved: '2017-06-16T21:10:06.000-04:00',
        }),
      );

      const pagamento = await criarGateway().getPayment('1');

      expect(pagamento.approvedAt).toEqual(
        new Date('2017-06-17T01:10:06.000Z'),
      );
    });

    it.each([
      ['ausente', undefined],
      ['null', null],
      ['inválida', 'não é data'],
    ])('date_approved %s vira approvedAt undefined', async (_caso, valor) => {
      fetchFalso.mockResolvedValue(
        resposta(200, {
          id: 1,
          status: 'approved',
          transaction_amount: 10,
          date_approved: valor,
        }),
      );

      const pagamento = await criarGateway().getPayment('1');

      expect(pagamento.approvedAt).toBeUndefined();
    });

    it('404 vira PaymentNotFoundError', async () => {
      fetchFalso.mockResolvedValue(resposta(404, { message: 'not found' }));
      await expect(criarGateway().getPayment('999')).rejects.toBeInstanceOf(
        PaymentNotFoundError,
      );
    });

    it('lança GatewayUnavailableError em 5xx', async () => {
      fetchFalso.mockResolvedValue(resposta(503, { message: 'fora' }));
      await expect(criarGateway().getPayment('1')).rejects.toBeInstanceOf(
        GatewayUnavailableError,
      );
    });

    it('lança GatewayUnavailableError em erro de rede', async () => {
      fetchFalso.mockRejectedValue(new TypeError('fetch failed'));
      await expect(criarGateway().getPayment('1')).rejects.toBeInstanceOf(
        GatewayUnavailableError,
      );
    });

    it('lança GatewayUnavailableError em timeout', async () => {
      fetchFalso.mockRejectedValue(new DOMException('timeout', 'TimeoutError'));
      await expect(criarGateway().getPayment('1')).rejects.toBeInstanceOf(
        GatewayUnavailableError,
      );
    });

    it('não vaza o token na mensagem nem no objeto do erro', async () => {
      fetchFalso.mockRejectedValue(new Error(`falha com Bearer ${TOKEN}`));

      const erro = await criarGateway()
        .getPayment('1')
        .catch((e: unknown) => e);

      expect(erro).toBeInstanceOf(GatewayUnavailableError);
      const e = erro as GatewayUnavailableError;
      expect(e.message).not.toContain(TOKEN);
      expect(JSON.stringify(e, Object.getOwnPropertyNames(e))).not.toContain(
        TOKEN,
      );
    });

    it('não vaza o token quando o gateway responde erro', async () => {
      fetchFalso.mockResolvedValue(resposta(500, { echo: `Bearer ${TOKEN}` }));

      const erro = await criarGateway()
        .getPayment('1')
        .catch((e: unknown) => e);

      const e = erro as GatewayUnavailableError;
      expect(e).toBeInstanceOf(GatewayUnavailableError);
      expect(JSON.stringify(e, Object.getOwnPropertyNames(e))).not.toContain(
        TOKEN,
      );
    });
  });
});
