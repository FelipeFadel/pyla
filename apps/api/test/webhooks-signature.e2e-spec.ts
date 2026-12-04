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

describe('POST /webhooks/mercadopago: assinatura (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let secret: string;
  const gateway = new FakePaymentGateway();
  // Relógio fixo: a tolerância de 5 minutos do ts não depende do dia da suíte.
  const now = new Date('2026-03-10T12:00:00.000Z');
  const requestId = 'req-abc';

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

  beforeEach(async () => {
    gateway.reset();
    await prisma.webhookEvent.deleteMany();
  });

  afterAll(async () => {
    await prisma.webhookEvent.deleteMany();
    await app.close();
  });

  const server = () => request(app.getHttpServer());

  // Assinatura como o Mercado Pago a montaria.
  function assinar(dataId: string, ts: number, withSecret = secret) {
    const v1 = createHmac('sha256', withSecret)
      .update(`id:${dataId};request-id:${requestId};ts:${ts};`)
      .digest('hex');
    return `ts=${ts},v1=${v1}`;
  }

  const enviar = (type: string, signature?: string) => {
    const req = server()
      .post(`/webhooks/mercadopago?data.id=123&type=${type}`)
      .set('x-request-id', requestId);
    if (signature) req.set('x-signature', signature);
    return req.send({ action: 'payment.updated', data: { id: '123' } });
  };

  async function nadaMudou() {
    expect(gateway.getPaymentCalls).toEqual([]);
    expect(await prisma.subscriptionOrder.count()).toBe(0);
    expect(await prisma.subscription.count()).toBe(0);
    expect(await prisma.payment.count()).toBe(0);
  }

  async function eventoUnico() {
    const events = await prisma.webhookEvent.findMany();
    expect(events).toHaveLength(1);
    return events[0];
  }

  it('sem x-signature: 401, sem consultar o gateway e grava o evento inválido', async () => {
    const res = await enviar('payment').expect(401);

    expect(res.body.statusCode).toBe(401);
    expect(res.body.path).toBeDefined();
    await nadaMudou();
    const event = await eventoUnico();
    expect(event).toMatchObject({
      signatureValid: false,
      outcome: 'SIGNATURE_INVALID',
      type: 'payment',
      gatewayPaymentId: '123',
    });
  });

  it('com segredo errado: 401 e o segredo não aparece na resposta', async () => {
    const res = await enviar(
      'payment',
      assinar('123', now.getTime(), 'outro-segredo'),
    ).expect(401);

    expect(JSON.stringify(res.body)).not.toContain(secret);
    await nadaMudou();
    expect(await eventoUnico()).toMatchObject({
      signatureValid: false,
      outcome: 'SIGNATURE_INVALID',
    });
  });

  it('com ts vencido (mais de 5 minutos): 401', async () => {
    const vencido = now.getTime() - 5 * 60_000 - 1;
    await enviar('payment', assinar('123', vencido)).expect(401);

    await nadaMudou();
    expect(await eventoUnico()).toMatchObject({
      signatureValid: false,
      outcome: 'SIGNATURE_INVALID',
    });
  });

  it('assinatura válida e type diferente de payment: 200 e grava IGNORED', async () => {
    await enviar('merchant_order', assinar('123', now.getTime())).expect(200);

    await nadaMudou();
    const event = await eventoUnico();
    expect(event).toMatchObject({
      signatureValid: true,
      outcome: 'IGNORED',
      type: 'merchant_order',
      gatewayPaymentId: '123',
    });
    expect(event.payload).toEqual({
      action: 'payment.updated',
      data: { id: '123' },
    });
    expect(JSON.stringify(event.payload)).not.toContain(secret);
  });

  it('com ts em segundos, como o sandbox envia: 200', async () => {
    await enviar('merchant_order', assinar('123', now.getTime() / 1000)).expect(
      200,
    );

    expect(await eventoUnico()).toMatchObject({
      signatureValid: true,
      outcome: 'IGNORED',
    });
  });

  it('a rota responde sem sessão, e uma rota autenticada segue fechada', async () => {
    await enviar('merchant_order', assinar('123', now.getTime())).expect(200);

    await server()
      .post('/subscription-orders')
      .send({ planId: '00000000-0000-4000-8000-000000000000' })
      .expect(401);
  });
});
