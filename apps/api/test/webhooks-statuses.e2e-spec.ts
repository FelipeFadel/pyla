import { createHmac } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Clock } from '../src/common/clock.js';
import { configureApp } from '../src/common/setup-app.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { PaymentGateway } from '../src/subscriptions/gateway/payment-gateway.js';
import { isPremium } from '../src/subscriptions/premium.js';
import { FakePaymentGateway } from './fake-payment-gateway.js';

describe('POST /webhooks/mercadopago: recusado, em análise e estorno (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let secret: string;
  const gateway = new FakePaymentGateway();
  const start = new Date('2026-01-31T12:00:00.000Z');
  let now = start;
  const requestId = 'req-abc';
  const gatewayPaymentId = '123';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, PrismaModule],
    })
      .overrideProvider(Clock)
      .useValue({ now: () => now })
      .overrideProvider(PaymentGateway)
      .useValue(gateway)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = moduleRef.get(PrismaService);
    secret = process.env.PAGAMENTO_WEBHOOK_SECRET as string;
  });

  async function limpar() {
    await prisma.webhookEvent.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.subscriptionOrder.deleteMany();
    await prisma.subscription.deleteMany();
    await prisma.plan.deleteMany();
    await prisma.user.deleteMany();
  }

  beforeEach(async () => {
    gateway.reset();
    now = start;
    await limpar();
  });

  afterAll(async () => {
    await limpar();
    await app.close();
  });

  const server = () => request(app.getHttpServer());

  async function pedido() {
    const res = await server()
      .post('/auth/register')
      .send({ email: 'a@x.com', password: 'senha1234' })
      .expect(201);
    const cookie = (res.headers['set-cookie'] as unknown as string[])[0].split(
      ';',
    )[0];
    const plan = await prisma.plan.create({
      data: { name: 'Premium', nameKey: 'premium', priceCents: 1990 },
    });
    const created = await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId: plan.id })
      .expect(201);
    return { orderId: created.body.data.id as string };
  }

  function gatewayDiz(orderId: string, status: string) {
    gateway.payments.set(gatewayPaymentId, {
      gatewayPaymentId,
      status,
      amountCents: 1990,
      externalReference: orderId,
    });
  }

  function notificar() {
    const ts = now.getTime();
    const v1 = createHmac('sha256', secret)
      .update(`id:${gatewayPaymentId};request-id:${requestId};ts:${ts};`)
      .digest('hex');
    return server()
      .post(`/webhooks/mercadopago?data.id=${gatewayPaymentId}&type=payment`)
      .set('x-request-id', requestId)
      .set('x-signature', `ts=${ts},v1=${v1}`)
      .send({ action: 'payment.updated', data: { id: gatewayPaymentId } });
  }

  async function ultimoOutcome() {
    const events = await prisma.webhookEvent.findMany({
      orderBy: { receivedAt: 'desc' },
    });
    return events[0].outcome;
  }

  async function premiumAgora() {
    const subscription = await prisma.subscription.findFirst();
    return isPremium(subscription, now);
  }

  async function pedidoPago() {
    const { orderId } = await pedido();
    gatewayDiz(orderId, 'approved');
    await notificar().expect(200);
    return orderId;
  }

  it.each(['rejected', 'cancelled'])(
    '%s com o pedido PENDING deixa o pedido REFUSED e a pessoa gratuita',
    async (status) => {
      const { orderId } = await pedido();
      gatewayDiz(orderId, status);

      await notificar().expect(200);

      const order = await prisma.subscriptionOrder.findUniqueOrThrow({
        where: { id: orderId },
      });
      expect(order.status).toBe('REFUSED');
      expect(await prisma.subscription.count()).toBe(0);
      expect(await premiumAgora()).toBe(false);
      expect(await ultimoOutcome()).toBe('REFUSED');
    },
  );

  it.each(['in_process', 'pending'])(
    '%s deixa o pedido PENDING, sem assinatura, com o evento gravado',
    async (status) => {
      const { orderId } = await pedido();
      gatewayDiz(orderId, status);

      await notificar().expect(200);

      const order = await prisma.subscriptionOrder.findUniqueOrThrow({
        where: { id: orderId },
      });
      expect(order.status).toBe('PENDING');
      expect(await prisma.subscription.count()).toBe(0);
      expect((await prisma.payment.findMany())[0].status).toBe(status);
      expect(await ultimoOutcome()).toBe('PENDING');
    },
  );

  it.each(['refunded', 'charged_back'])(
    '%s de pedido PAID cancela a assinatura no fim do período e mantém o acesso até lá',
    async (status) => {
      const orderId = await pedidoPago();
      const before = await prisma.subscription.findFirstOrThrow();
      gatewayDiz(orderId, status);

      await notificar().expect(200);

      const subscription = await prisma.subscription.findFirstOrThrow();
      expect(subscription.status).toBe('CANCELED');
      expect(subscription.cancelAtPeriodEnd).toBe(true);
      expect(subscription.currentPeriodEnd).toEqual(before.currentPeriodEnd);
      const order = await prisma.subscriptionOrder.findUniqueOrThrow({
        where: { id: orderId },
      });
      expect(order.status).toBe('PAID');
      expect((await prisma.payment.findMany())[0].status).toBe(status);
      expect(await ultimoOutcome()).toBe('CANCELED_AT_PERIOD_END');

      expect(await premiumAgora()).toBe(true);
      now = new Date(before.currentPeriodEnd!.getTime() + 1000);
      expect(await premiumAgora()).toBe(false);
    },
  );

  it('o mesmo estorno repetido não muda nada e fica IGNORED', async () => {
    const orderId = await pedidoPago();
    gatewayDiz(orderId, 'refunded');
    await notificar().expect(200);
    const first = await prisma.subscription.findFirstOrThrow();

    await notificar().expect(200);

    expect(await prisma.subscription.findFirstOrThrow()).toEqual(first);
    expect(await ultimoOutcome()).toBe('IGNORED');
  });

  it('estorno de pagamento que o Pyla não conhece como aprovado fica IGNORED', async () => {
    const { orderId } = await pedido();
    gatewayDiz(orderId, 'refunded');

    await notificar().expect(200);

    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('PENDING');
    expect(await prisma.subscription.count()).toBe(0);
    expect(await ultimoOutcome()).toBe('IGNORED');
  });
});
