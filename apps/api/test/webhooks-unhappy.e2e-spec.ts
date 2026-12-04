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
import {
  GatewayUnavailableError,
  PaymentGateway,
  PaymentNotFoundError,
} from '../src/subscriptions/gateway/payment-gateway.js';
import { FakePaymentGateway } from './fake-payment-gateway.js';

describe('POST /webhooks/mercadopago: pedido desconhecido, valor divergente e gateway fora (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let secret: string;
  const gateway = new FakePaymentGateway();
  const now = new Date('2026-01-31T12:00:00.000Z');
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

  function gatewayDiz(externalReference: string, amountCents = 1990) {
    gateway.payments.set(gatewayPaymentId, {
      gatewayPaymentId,
      status: 'approved',
      amountCents,
      externalReference,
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

  async function nadaMudou(orderId?: string) {
    if (orderId) {
      const order = await prisma.subscriptionOrder.findUniqueOrThrow({
        where: { id: orderId },
      });
      expect(order.status).toBe('PENDING');
    }
    expect(await prisma.subscription.count()).toBe(0);
    expect(await prisma.payment.count()).toBe(0);
  }

  it('pagamento que o gateway não conhece responde 200, grava UNKNOWN_ORDER e não muda nada', async () => {
    const { orderId } = await pedido();
    gateway.getPaymentError = new PaymentNotFoundError();

    await notificar().expect(200);

    expect(await ultimoOutcome()).toBe('UNKNOWN_ORDER');
    await nadaMudou(orderId);
  });

  it('external_reference que não é de nenhum pedido responde 200, grava UNKNOWN_ORDER e não muda nada', async () => {
    const { orderId } = await pedido();
    gatewayDiz('pedido-que-nao-existe');

    await notificar().expect(200);

    expect(await ultimoOutcome()).toBe('UNKNOWN_ORDER');
    await nadaMudou(orderId);
  });

  it('aprovado com valor diferente do preço do pedido não ativa e grava DIVERGENT', async () => {
    const { orderId } = await pedido();
    gatewayDiz(orderId, 100);

    await notificar().expect(200);

    expect(await ultimoOutcome()).toBe('DIVERGENT');
    await nadaMudou(orderId);
  });

  it('gateway fora na consulta responde 502 no formato de erro, grava GATEWAY_ERROR e não muda nada', async () => {
    const { orderId } = await pedido();
    gateway.getPaymentError = new GatewayUnavailableError();

    const res = await notificar().expect(502);

    expect(res.body).toMatchObject({ statusCode: 502, error: 'Bad Gateway' });
    expect(res.body.message).toMatch(/gateway de pagamento/i);
    expect(await ultimoOutcome()).toBe('GATEWAY_ERROR');
    await nadaMudou(orderId);
  });

  it('o mesmo aviso com o gateway de volta ativa normalmente', async () => {
    const { orderId } = await pedido();
    gateway.getPaymentError = new GatewayUnavailableError();
    await notificar().expect(502);

    gateway.getPaymentError = undefined;
    gatewayDiz(orderId);
    await notificar().expect(200);

    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('PAID');
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe(
      'ACTIVE',
    );
    expect(await ultimoOutcome()).toBe('ACTIVATED');
  });
});
