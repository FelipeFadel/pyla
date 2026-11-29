import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/setup-app.js';
import { PaymentGateway } from '../src/subscriptions/gateway/payment-gateway.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('POST /subscription-orders/:id/payments (e2e)', () => {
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

  async function sessao(email = 'a@x.com') {
    const res = await server()
      .post('/auth/register')
      .send({ email, password: 'senha1234' })
      .expect(201);
    return {
      cookie: (res.headers['set-cookie'] as unknown as string[])[0].split(
        ';',
      )[0],
      userId: res.body.data.id as string,
    };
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
      identification: { type: 'CPF', number: '12345678909' },
    },
  };

  const pagar = (cookie: string, orderId: string, body: object = corpo) =>
    server()
      .post(`/subscription-orders/${orderId}/payments`)
      .set('Cookie', cookie)
      .send(body);

  it.each([
    ['approved', 'accredited', 'pay-123'],
    ['in_process', 'pending_review_manual', 'pay-456'],
  ])(
    'gateway responde %s: 201, pedido segue PENDING e pagamento gravado (CA3, CA5)',
    async (status, statusDetail, gatewayPaymentId) => {
      const { cookie } = await sessao();
      const orderId = await pedido(cookie);
      createCardPayment.mockResolvedValue({
        gatewayPaymentId,
        status,
        statusDetail,
      });

      const res = await pagar(cookie, orderId);

      expect(res.status).toBe(201);
      expect(res.body.data).toEqual({
        orderId,
        orderStatus: 'PENDING',
        paymentStatus: status,
      });
      const payments = await prisma.payment.findMany();
      expect(payments).toHaveLength(1);
      expect(payments[0]).toMatchObject({
        orderId,
        gatewayPaymentId,
        status,
        statusDetail,
        amountCents: 1990,
      });
      const order = await prisma.subscriptionOrder.findUniqueOrThrow({
        where: { id: orderId },
      });
      expect(order.status).toBe('PENDING');
      expect(await prisma.subscription.count()).toBe(0);
      expect(createCardPayment).toHaveBeenCalledTimes(1);
      expect(createCardPayment).toHaveBeenCalledWith({
        amountCents: 1990,
        token: corpo.token,
        paymentMethodId: corpo.paymentMethodId,
        issuerId: corpo.issuerId,
        payer: { email: 'a@x.com', identification: corpo.payer.identification },
        orderId,
        description: 'Assinatura Pyla Premium',
        idempotencyKey: `${orderId}:1`,
      });
    },
  );

  it('corpo com amount: 400 e o gateway não é chamado (CA3)', async () => {
    const { cookie } = await sessao();
    const orderId = await pedido(cookie);

    const res = await pagar(cookie, orderId, { ...corpo, amount: 1 });

    expect(res.status).toBe(400);
    expect(createCardPayment).not.toHaveBeenCalled();
    expect(await prisma.payment.count()).toBe(0);
  });

  it('corpo sem token: 400', async () => {
    const { cookie } = await sessao();
    const orderId = await pedido(cookie);
    const { token: _token, ...semToken } = corpo;

    const res = await pagar(cookie, orderId, semToken);

    expect(res.status).toBe(400);
    expect(createCardPayment).not.toHaveBeenCalled();
  });

  it('id que não é UUID: 400', async () => {
    const { cookie } = await sessao();

    const res = await pagar(cookie, 'nao-e-uuid');

    expect(res.status).toBe(400);
  });

  it('pedido de outro usuário: 404 e o gateway não é chamado (RN21)', async () => {
    const dono = await sessao('dono@x.com');
    const orderId = await pedido(dono.cookie);
    const outro = await sessao('outro@x.com');

    const res = await pagar(outro.cookie, orderId);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Pedido não encontrado.');
    expect(createCardPayment).not.toHaveBeenCalled();
    expect(await prisma.payment.count()).toBe(0);
  });

  it('pedido inexistente: 404', async () => {
    const { cookie } = await sessao();

    const res = await pagar(cookie, '3f2b8c1e-9a4d-4e6f-8b1a-2c3d4e5f6a7b');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Pedido não encontrado.');
  });

  it('sem sessão: 401', async () => {
    const res = await server()
      .post(
        '/subscription-orders/3f2b8c1e-9a4d-4e6f-8b1a-2c3d4e5f6a7b/payments',
      )
      .send(corpo);

    expect(res.status).toBe(401);
    expect(createCardPayment).not.toHaveBeenCalled();
  });
});
