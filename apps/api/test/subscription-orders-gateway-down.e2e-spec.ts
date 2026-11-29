import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/setup-app.js';
import {
  GatewayUnavailableError,
  PaymentGateway,
} from '../src/subscriptions/gateway/payment-gateway.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('POST /subscription-orders/:id/payments, gateway fora do ar (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  // Gateway falso: nenhuma chamada real ao Mercado Pago.
  const createCardPayment = vi.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, PrismaModule],
    })
      .overrideProvider(PaymentGateway)
      .useValue({ createCardPayment })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = moduleRef.get(PrismaService);
  });

  async function limpar() {
    await prisma.payment.deleteMany();
    await prisma.subscriptionOrder.deleteMany();
    await prisma.subscription.deleteMany();
    await prisma.plan.deleteMany();
    await prisma.user.deleteMany();
  }

  beforeEach(async () => {
    createCardPayment.mockReset();
    await limpar();
  });

  afterAll(async () => {
    await limpar();
    await app.close();
  });

  const server = () => request(app.getHttpServer());

  async function sessao() {
    const res = await server()
      .post('/auth/register')
      .send({ email: 'a@x.com', password: 'senha1234' })
      .expect(201);
    return (res.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
  }

  async function pedido(cookie: string) {
    const plan = await prisma.plan.create({
      data: { name: 'Premium', nameKey: 'premium', priceCents: 1990 },
    });
    const res = await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId: plan.id })
      .expect(201);
    return res.body.data.id as string;
  }

  const corpo = {
    token: 'tok-abc',
    paymentMethodId: 'visa',
    issuerId: '25',
    payer: {
      email: 'comprador@x.com',
      identification: { type: 'CPF', number: '12345678909' },
    },
  };

  const pagar = (cookie: string, orderId: string) =>
    server()
      .post(`/subscription-orders/${orderId}/payments`)
      .set('Cookie', cookie)
      .send(corpo);

  it('gateway indisponível: 502 em português, pedido PENDING, sem Payment (CA9)', async () => {
    const cookie = await sessao();
    const orderId = await pedido(cookie);
    createCardPayment.mockRejectedValueOnce(
      new GatewayUnavailableError('timeout'),
    );

    const res = await pagar(cookie, orderId);

    expect(res.status).toBe(502);
    expect(res.body).toEqual({
      statusCode: 502,
      error: 'Bad Gateway',
      message:
        'Não foi possível falar com o gateway de pagamento. Tente novamente em instantes.',
      path: `/subscription-orders/${orderId}/payments`,
      timestamp: expect.any(String),
    });
    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('PENDING');
    expect(order.payingSince).toBeNull();
    expect(await prisma.payment.count()).toBe(0);
  });

  it('segunda tentativa funciona e reutiliza a mesma chave de idempotência (CA9)', async () => {
    const cookie = await sessao();
    const orderId = await pedido(cookie);
    createCardPayment.mockRejectedValueOnce(
      new GatewayUnavailableError('rede'),
    );
    createCardPayment.mockResolvedValueOnce({
      gatewayPaymentId: 'pay-retry',
      status: 'approved',
      statusDetail: 'accredited',
    });

    const primeira = await pagar(cookie, orderId);
    const segunda = await pagar(cookie, orderId);

    expect(primeira.status).toBe(502);
    expect(segunda.status).toBe(201);
    expect(createCardPayment).toHaveBeenCalledTimes(2);
    const chaves = createCardPayment.mock.calls.map(
      ([input]) => (input as { idempotencyKey: string }).idempotencyKey,
    );
    expect(chaves[0]).toBe(`${orderId}:1`);
    expect(chaves[1]).toBe(chaves[0]);
    expect(await prisma.payment.count()).toBe(1);
    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('PENDING');
  });

  it('erro que não é do gateway continua 500 (só GatewayUnavailableError vira 502)', async () => {
    const cookie = await sessao();
    const orderId = await pedido(cookie);
    createCardPayment.mockRejectedValueOnce(new Error('falha genérica'));

    const res = await pagar(cookie, orderId);

    expect(res.status).toBe(500);
    expect(await prisma.payment.count()).toBe(0);
  });
});
