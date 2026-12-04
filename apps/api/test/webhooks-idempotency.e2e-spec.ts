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
import { ConfigService } from '@nestjs/config';
import { SubscriptionsRepository } from '../src/subscriptions/subscriptions.repository.js';
import { PaymentGateway } from '../src/subscriptions/gateway/payment-gateway.js';
import { FakePaymentGateway } from './fake-payment-gateway.js';

describe('POST /webhooks/mercadopago: repetição e atraso (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let secret: string;
  const gateway = new FakePaymentGateway();
  const start = new Date('2026-01-31T12:00:00.000Z');
  let now = start;
  const requestId = 'req-abc';
  const gatewayPaymentId = '123';
  const CONCORRENTES = 10;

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
    // Servidor já ouvindo: os avisos simultâneos chegam juntos de verdade.
    await app.listen(0);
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

  function gatewayDiz(orderId: string, status = 'approved') {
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

  async function esperarUmEfeito(orderId: string, ignorados: number) {
    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('PAID');
    const payments = await prisma.payment.findMany();
    expect(payments).toHaveLength(1);
    expect(payments[0].status).toBe('approved');
    const subscriptions = await prisma.subscription.findMany();
    expect(subscriptions).toHaveLength(1);
    expect(subscriptions[0].currentPeriodEnd).toEqual(
      new Date('2026-02-28T12:00:00.000Z'),
    );
    const outcomes = (await prisma.webhookEvent.findMany()).map(
      (e) => e.outcome,
    );
    expect(outcomes.filter((o) => o === 'ACTIVATED')).toHaveLength(1);
    expect(outcomes.filter((o) => o === 'IGNORED')).toHaveLength(ignorados);
  }

  it('a mesma notificação duas vezes em sequência tem efeito uma só vez', async () => {
    const { orderId } = await pedido();
    gatewayDiz(orderId);

    await notificar().expect(200);
    // O relógio avança: o período da segunda não pode andar.
    now = new Date(start.getTime() + 60 * 1000);
    await notificar().expect(200);

    await esperarUmEfeito(orderId, 1);
  });

  it('a mesma notificação ao mesmo tempo (pagamento novo) tem efeito uma só vez', async () => {
    const { orderId } = await pedido();
    gatewayDiz(orderId);

    const responses = await Promise.all(
      Array.from({ length: CONCORRENTES }, () => notificar()),
    );

    for (const res of responses) {
      expect(res.status).toBeGreaterThanOrEqual(200);
      expect(res.status).toBeLessThan(300);
    }
    await esperarUmEfeito(orderId, CONCORRENTES - 1);
  });

  it('chamadas simultâneas ao repositório com pagamento novo: um efeito, sem erro', async () => {
    const { orderId } = await pedido();
    // Um cliente por chamada (pools separados): as transações correm de verdade
    // em paralelo, sem a fila de um cliente só.
    const config = app.get(ConfigService);
    const clients = Array.from(
      { length: CONCORRENTES },
      () => new PrismaService(config),
    );
    const apply = (_: unknown, i: number) =>
      new SubscriptionsRepository(clients[i]).applyApprovedPayment({
        orderId,
        gatewayPaymentId,
        status: 'approved',
        amountCents: 1990,
        periodEnd: new Date('2026-02-28T12:00:00.000Z'),
      });

    const results = await Promise.all(
      Array.from({ length: CONCORRENTES }, apply),
    ).finally(() => Promise.all(clients.map((c) => c.$disconnect())));

    expect(results.filter((r) => r === 'ACTIVATED')).toHaveLength(1);
    expect(results.filter((r) => r === 'IGNORED')).toHaveLength(
      CONCORRENTES - 1,
    );
    expect(await prisma.payment.count()).toBe(1);
    expect(await prisma.subscription.count()).toBe(1);
  });

  it('in_process depois de o pedido estar PAID não altera nada e fica IGNORED', async () => {
    const { orderId } = await pedido();
    gatewayDiz(orderId);
    await notificar().expect(200);

    gatewayDiz(orderId, 'in_process');
    await notificar().expect(200);

    await esperarUmEfeito(orderId, 1);
  });

  it('aprovação para pedido já REFUSED não ativa nada e fica IGNORED', async () => {
    const { orderId } = await pedido();
    await prisma.subscriptionOrder.update({
      where: { id: orderId },
      data: { status: 'REFUSED' },
    });
    gatewayDiz(orderId);

    await notificar().expect(200);

    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('REFUSED');
    expect(await prisma.subscription.count()).toBe(0);
    const events = await prisma.webhookEvent.findMany();
    expect(events).toHaveLength(1);
    expect(events[0].outcome).toBe('IGNORED');
  });
});
