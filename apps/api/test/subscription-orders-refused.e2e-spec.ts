import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/setup-app.js';
import { PaymentGateway } from '../src/subscriptions/gateway/payment-gateway.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Recusa do gateway em POST /subscription-orders/:id/payments (e2e)', () => {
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

  const corpo = {
    token: 'tok-abc',
    paymentMethodId: 'visa',
    issuerId: '25',
    payer: {
      email: 'comprador@x.com',
      identification: { type: 'CPF', number: '12345678909' },
    },
  };

  it('gateway responde rejected: pedido REFUSED, pagamento gravado e novo pedido possível (CA4)', async () => {
    const reg = await server()
      .post('/auth/register')
      .send({ email: 'a@x.com', password: 'senha1234' })
      .expect(201);
    const cookie = (reg.headers['set-cookie'] as unknown as string[])[0].split(
      ';',
    )[0];
    const plan = await prisma.plan.create({
      data: { name: 'Premium', nameKey: 'premium', priceCents: 1990 },
    });
    const criado = await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId: plan.id })
      .expect(201);
    const orderId = criado.body.data.id as string;
    createCardPayment.mockResolvedValue({
      gatewayPaymentId: 'pay-rej-1',
      status: 'rejected',
      statusDetail: 'cc_rejected_other_reason',
    });

    const res = await server()
      .post(`/subscription-orders/${orderId}/payments`)
      .set('Cookie', cookie)
      .send(corpo);

    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      orderId,
      orderStatus: 'REFUSED',
      paymentStatus: 'rejected',
    });
    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('REFUSED');
    const payments = await prisma.payment.findMany();
    expect(payments).toHaveLength(1);
    expect(payments[0]).toMatchObject({
      orderId,
      gatewayPaymentId: 'pay-rej-1',
      status: 'rejected',
      statusDetail: 'cc_rejected_other_reason',
      amountCents: 1990,
    });
    // O usuário continua gratuito.
    expect(await prisma.subscription.count()).toBe(0);

    // Tentar de novo cria um pedido novo.
    const novo = await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId: plan.id });
    expect(novo.status).toBe(201);
    expect(novo.body.data.id).not.toBe(orderId);
    const antigo = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(antigo.status).toBe('REFUSED');
  });
});
