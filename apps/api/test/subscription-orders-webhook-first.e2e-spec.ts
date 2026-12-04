import { createHmac } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/setup-app.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { PaymentGateway } from '../src/subscriptions/gateway/payment-gateway.js';
import { FakePaymentGateway } from './fake-payment-gateway.js';

describe('POST /subscription-orders/:id/payments: webhook antes da resposta da cobrança (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let secret: string;
  const gateway = new FakePaymentGateway();
  const requestId = 'req-abc';
  const gatewayPaymentId = '123';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, PrismaModule],
    })
      .overrideProvider(PaymentGateway)
      .useValue(gateway)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    // Servidor já ouvindo: o webhook chega com o pagamento ainda em curso.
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
    vi.restoreAllMocks();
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
    return { cookie, orderId: created.body.data.id as string };
  }

  function notificar() {
    const ts = Date.now();
    const v1 = createHmac('sha256', secret)
      .update(`id:${gatewayPaymentId};request-id:${requestId};ts:${ts};`)
      .digest('hex');
    return server()
      .post(`/webhooks/mercadopago?data.id=${gatewayPaymentId}&type=payment`)
      .set('x-request-id', requestId)
      .set('x-signature', `ts=${ts},v1=${v1}`)
      .send({ action: 'payment.updated', data: { id: gatewayPaymentId } });
  }

  it.each([
    // webhook, resposta da cobrança, pedido, status gravado
    ['approved', 'approved', 'PAID', 'approved'],
    ['approved', 'in_process', 'PAID', 'approved'],
    ['rejected', 'rejected', 'REFUSED', 'rejected'],
    ['in_process', 'in_process', 'PENDING', 'in_process'],
  ])(
    'webhook %s antes de a cobrança responder %s: sucesso, pedido %s e um só Payment %s',
    async (webhookStatus, chargeStatus, orderStatus, paymentStatus) => {
      const { cookie, orderId } = await pedido();
      let webhookResponse: number | undefined;
      vi.spyOn(gateway, 'createCardPayment').mockImplementation(async () => {
        gateway.payments.set(gatewayPaymentId, {
          gatewayPaymentId,
          status: webhookStatus,
          amountCents: 1990,
          externalReference: orderId,
        });
        webhookResponse = (await notificar()).status;
        return { gatewayPaymentId, status: chargeStatus };
      });

      const res = await server()
        .post(`/subscription-orders/${orderId}/payments`)
        .set('Cookie', cookie)
        .send({
          token: 'tok-abc',
          paymentMethodId: 'visa',
          issuerId: '25',
          payer: { identification: { type: 'CPF', number: '12345678909' } },
        });

      expect(webhookResponse).toBe(200);
      expect(res.status).toBe(201);
      expect(res.body.data).toEqual({
        orderId,
        orderStatus,
        paymentStatus: chargeStatus,
      });
      const payments = await prisma.payment.findMany();
      expect(payments).toHaveLength(1);
      expect(payments[0]).toMatchObject({
        orderId,
        gatewayPaymentId,
        status: paymentStatus,
      });
      const order = await prisma.subscriptionOrder.findUniqueOrThrow({
        where: { id: orderId },
      });
      expect(order.status).toBe(orderStatus);
      expect(order.payingSince).toBeNull();
    },
  );
});
