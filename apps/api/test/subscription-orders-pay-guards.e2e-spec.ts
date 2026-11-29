import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Clock } from '../src/common/clock.js';
import { configureApp } from '../src/common/setup-app.js';
import { PaymentGateway } from '../src/subscriptions/gateway/payment-gateway.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('POST /subscription-orders/:id/payments, recusas (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let agora = new Date();
  // Gateway falso: nenhuma chamada real ao Mercado Pago.
  const createCardPayment = vi.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, PrismaModule],
    })
      .overrideProvider(PaymentGateway)
      .useValue({ createCardPayment })
      .overrideProvider(Clock)
      .useValue({ now: () => agora })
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
    agora = new Date();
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

  async function plano() {
    return prisma.plan.create({
      data: { name: 'Premium', nameKey: 'premium', priceCents: 1990 },
    });
  }

  async function pedido(cookie: string) {
    const p = await plano();
    const res = await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId: p.id })
      .expect(201);
    return res.body.data.id as string;
  }

  // Pedido criado direto no banco, em qualquer estado.
  async function pedidoNoBanco(
    userId: string,
    status: 'PENDING' | 'PAID' | 'REFUSED' | 'EXPIRED',
  ) {
    const p = await plano();
    const order = await prisma.subscriptionOrder.create({
      data: {
        userId,
        planId: p.id,
        priceCents: 1990,
        status,
        expiresAt: new Date(agora.getTime() + 24 * 60 * 60 * 1000),
      },
    });
    return order.id;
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

  it.each(['approved', 'in_process'])(
    'pedido que já tem pagamento %s: 409 sem chamar o gateway (CA6)',
    async (status) => {
      const { cookie } = await sessao();
      const orderId = await pedido(cookie);
      await prisma.payment.create({
        data: {
          orderId,
          gatewayPaymentId: `pay-${status}`,
          status,
          amountCents: 1990,
        },
      });

      const res = await pagar(cookie, orderId);

      expect(res.status).toBe(409);
      expect(createCardPayment).not.toHaveBeenCalled();
      expect(await prisma.payment.count()).toBe(1);
    },
  );

  it('pedido de outro usuário: 404 sem chamar o gateway (CA10)', async () => {
    const dono = await sessao('dono@x.com');
    const orderId = await pedido(dono.cookie);
    const outro = await sessao('outro@x.com');

    const res = await pagar(outro.cookie, orderId);

    expect(res.status).toBe(404);
    expect(createCardPayment).not.toHaveBeenCalled();
  });

  it('pedido REFUSED: 409, não é tocado e não chama o gateway (CA10)', async () => {
    const { cookie, userId } = await sessao();
    const orderId = await pedidoNoBanco(userId, 'REFUSED');

    const res = await pagar(cookie, orderId);

    expect(res.status).toBe(409);
    expect(createCardPayment).not.toHaveBeenCalled();
    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('REFUSED');
    expect(await prisma.payment.count()).toBe(0);
  });

  it.each(['PAID', 'EXPIRED'] as const)(
    'pedido %s: 409 sem chamar o gateway (CA10)',
    async (status) => {
      const { cookie, userId } = await sessao();
      const orderId = await pedidoNoBanco(userId, status);

      const res = await pagar(cookie, orderId);

      expect(res.status).toBe(409);
      expect(createCardPayment).not.toHaveBeenCalled();
    },
  );

  it('pedido pendente vencido: 409, segue PENDING e não chama o gateway (CA10)', async () => {
    const { cookie } = await sessao();
    const orderId = await pedido(cookie);
    agora = new Date(agora.getTime() + 25 * 60 * 60 * 1000);

    const res = await pagar(cookie, orderId);

    expect(res.status).toBe(409);
    expect(createCardPayment).not.toHaveBeenCalled();
    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('PENDING');
  });

  it('dois pagamentos simultâneos: um 201, um 409, gateway chamado uma vez (CA6)', async () => {
    const { cookie } = await sessao();
    const orderId = await pedido(cookie);
    createCardPayment.mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 150));
      return {
        gatewayPaymentId: 'pay-corrida',
        status: 'approved',
        statusDetail: 'accredited',
      };
    });

    const respostas = await Promise.all([
      pagar(cookie, orderId),
      pagar(cookie, orderId),
    ]);

    expect(respostas.map((r) => r.status).sort((a, b) => a - b)).toEqual([201, 409]);
    expect(createCardPayment).toHaveBeenCalledTimes(1);
    expect(await prisma.payment.count()).toBe(1);
  });

  it('gateway lança exceção: trava liberada e nova tentativa funciona', async () => {
    const { cookie } = await sessao();
    const orderId = await pedido(cookie);
    createCardPayment.mockRejectedValueOnce(new Error('falha genérica'));
    createCardPayment.mockResolvedValueOnce({
      gatewayPaymentId: 'pay-segunda',
      status: 'approved',
      statusDetail: 'accredited',
    });

    const primeira = await pagar(cookie, orderId);

    // O tratamento 502 é da Tarefa 8; aqui só importa que a trava libera.
    expect(primeira.status).toBe(500);
    const order = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.status).toBe('PENDING');
    expect(order.payingSince).toBeNull();

    const segunda = await pagar(cookie, orderId);

    expect(segunda.status).toBe(201);
    expect(createCardPayment).toHaveBeenCalledTimes(2);
    expect(await prisma.payment.count()).toBe(1);
  });
});
