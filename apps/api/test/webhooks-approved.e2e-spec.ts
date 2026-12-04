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
import { FakePaymentGateway } from './fake-payment-gateway.js';

describe('POST /webhooks/mercadopago: pagamento aprovado (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let secret: string;
  const gateway = new FakePaymentGateway();
  // Relógio mutável: 31/01 deixa o mês de calendário (31/01 -> 28/02) à prova.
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
    return {
      orderId: created.body.data.id as string,
      userId: res.body.data.id as string,
      planId: plan.id,
    };
  }

  // Sem approvedAt, vale o momento do processamento.
  function gatewayDiz(orderId: string, approvedAt?: Date) {
    gateway.payments.set(gatewayPaymentId, {
      gatewayPaymentId,
      status: 'approved',
      amountCents: 1990,
      externalReference: orderId,
      approvedAt,
    });
  }

  // Notificação assinada como o Mercado Pago a montaria, no horário do relógio.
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

  async function esperarAtivado(
    orderId: string,
    userId: string,
    planId: string,
  ) {
    expect(gateway.getPaymentCalls).toEqual([gatewayPaymentId]);
    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('PAID');
    const subscriptions = await prisma.subscription.findMany();
    expect(subscriptions).toHaveLength(1);
    expect(subscriptions[0]).toMatchObject({
      userId,
      planId,
      priceCents: 1990,
      status: 'ACTIVE',
      cancelAtPeriodEnd: false,
    });
    // 1 mês de calendário a partir da aprovação (31/01 -> 28/02).
    const expected = new Date('2026-02-28T12:00:00.000Z');
    expect(subscriptions[0].currentPeriodEnd).toEqual(expected);
    const events = await prisma.webhookEvent.findMany();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      signatureValid: true,
      outcome: 'ACTIVATED',
      type: 'payment',
      gatewayPaymentId,
    });
  }

  it('aprovado: pedido PAID, assinatura ACTIVE por 1 mês e 200 sem sessão', async () => {
    const { orderId, userId, planId } = await pedido();
    gatewayDiz(orderId);

    await notificar().expect(200);

    await esperarAtivado(orderId, userId, planId);
    const payment = await prisma.payment.findUniqueOrThrow({
      where: { gatewayPaymentId },
    });
    expect(payment).toMatchObject({
      orderId,
      status: 'approved',
      amountCents: 1990,
    });
  });

  it('aprovado dias antes do processamento: o mês conta da aprovação', async () => {
    const { orderId, userId } = await pedido();
    gatewayDiz(orderId, new Date('2026-01-31T12:05:00.000Z'));
    // O aviso só é processado três dias depois da aprovação.
    now = new Date('2026-02-03T12:00:00.000Z');

    await notificar().expect(200);

    const subscription = await prisma.subscription.findUniqueOrThrow({
      where: { userId },
    });
    expect(subscription.currentPeriodEnd).toEqual(
      new Date('2026-02-28T12:05:00.000Z'),
    );
  });

  it('pagamento que estava in_process vira approved, sem segundo Payment', async () => {
    const { orderId, userId, planId } = await pedido();
    await prisma.payment.create({
      data: {
        orderId,
        gatewayPaymentId,
        status: 'in_process',
        amountCents: 1990,
      },
    });
    gatewayDiz(orderId);

    await notificar().expect(200);

    await esperarAtivado(orderId, userId, planId);
    const payments = await prisma.payment.findMany();
    expect(payments).toHaveLength(1);
    expect(payments[0].status).toBe('approved');
  });

  it('pedido vencido (+25h) ativa mesmo assim, com o período a partir da aprovação', async () => {
    const { orderId, userId, planId } = await pedido();
    now = new Date(start.getTime() + 25 * 60 * 60 * 1000);
    gatewayDiz(orderId);

    await notificar().expect(200);

    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('PAID');
    const subscription = await prisma.subscription.findUniqueOrThrow({
      where: { userId },
    });
    expect(subscription).toMatchObject({ planId, status: 'ACTIVE' });
    // 01/02 13:00 + 1 mês = 01/03 13:00.
    expect(subscription.currentPeriodEnd).toEqual(
      new Date('2026-03-01T13:00:00.000Z'),
    );
  });

  it.each(['EXPIRED', 'CANCELED'] as const)(
    'assinatura anterior %s é reaproveitada: continua uma só linha',
    async (previous) => {
      const { orderId, userId, planId } = await pedido();
      const other = await prisma.plan.create({
        data: { name: 'Antigo', nameKey: 'antigo', priceCents: 990 },
      });
      const before = await prisma.subscription.create({
        data: {
          userId,
          planId: other.id,
          priceCents: 990,
          status: previous,
          currentPeriodEnd: new Date('2026-01-01T00:00:00.000Z'),
          cancelAtPeriodEnd: previous === 'CANCELED',
        },
      });
      gatewayDiz(orderId);

      await notificar().expect(200);

      await esperarAtivado(orderId, userId, planId);
      const [subscription] = await prisma.subscription.findMany();
      expect(subscription.id).toBe(before.id);
    },
  );
});
