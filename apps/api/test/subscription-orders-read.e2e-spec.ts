import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/common/setup-app.js';
import { PaymentGateway } from '../src/subscriptions/gateway/payment-gateway.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Apoio à tela de pagamento (e2e)', () => {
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

  const cartao = {
    token: 'tok-abc',
    paymentMethodId: 'visa',
    payer: { identification: { type: 'CPF', number: '12345678909' } },
  };

  it('GET /subscription-orders/:id devolve o pedido do dono com o estado atual (CA12)', async () => {
    const cookie = await sessao();
    const orderId = await pedido(cookie);
    await prisma.subscriptionOrder.update({
      where: { id: orderId },
      data: { status: 'PAID' },
    });

    const res = await server()
      .get(`/subscription-orders/${orderId}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: orderId,
      priceCents: 1990,
      status: 'PAID',
    });
  });

  it('GET /subscription-orders/:id de outro usuário: 404 (CA12)', async () => {
    const orderId = await pedido(await sessao('dono@x.com'));
    const outro = await sessao('outro@x.com');

    const res = await server()
      .get(`/subscription-orders/${orderId}`)
      .set('Cookie', outro);

    expect(res.status).toBe(404);
  });

  it('GET /subscription-orders/:id sem sessão: 401 (CA12)', async () => {
    const orderId = await pedido(await sessao());

    const res = await server().get(`/subscription-orders/${orderId}`);

    expect(res.status).toBe(401);
  });

  it('GET /payment-config devolve só a Public Key configurada (CA14)', async () => {
    const cookie = await sessao();

    const res = await server().get('/payment-config').set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ publicKey: process.env.PAGAMENTO_PUBLIC_KEY });
    const texto = JSON.stringify(res.body);
    expect(texto).not.toContain(process.env.PAGAMENTO_ACCESS_TOKEN as string);
    expect(texto).not.toContain(process.env.PAGAMENTO_WEBHOOK_SECRET as string);
  });

  it('GET /payment-config sem sessão: 401 (CA14)', async () => {
    const res = await server().get('/payment-config');

    expect(res.status).toBe(401);
  });

  it('pagamento com payer.email no corpo: 400 e o gateway não é chamado (CA15)', async () => {
    const cookie = await sessao();
    const orderId = await pedido(cookie);

    const res = await server()
      .post(`/subscription-orders/${orderId}/payments`)
      .set('Cookie', cookie)
      .send({
        ...cartao,
        payer: { ...cartao.payer, email: 'outro@x.com' },
      });

    expect(res.status).toBe(400);
    expect(createCardPayment).not.toHaveBeenCalled();
  });

  it('pagamento sem e-mail no corpo: o gateway recebe o e-mail da conta logada (CA15)', async () => {
    const cookie = await sessao('conta@x.com');
    const orderId = await pedido(cookie);
    createCardPayment.mockResolvedValue({
      gatewayPaymentId: 'pay-1',
      status: 'in_process',
    });

    const res = await server()
      .post(`/subscription-orders/${orderId}/payments`)
      .set('Cookie', cookie)
      .send(cartao);

    expect(res.status).toBe(201);
    expect(createCardPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        payer: {
          email: 'conta@x.com',
          identification: cartao.payer.identification,
        },
      }),
    );
  });
});
