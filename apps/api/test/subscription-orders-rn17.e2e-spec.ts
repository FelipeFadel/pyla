import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Clock } from '../src/common/clock.js';
import { configureApp } from '../src/common/setup-app.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('POST /subscription-orders: um pedido só (RN17) (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  // Relógio mutável: os testes adiantam o instante para vencer o pedido.
  const inicio = new Date('2026-03-10T12:00:00.000Z');
  let agora = inicio;
  const HORA = 60 * 60 * 1000;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, PrismaModule],
    })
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
    agora = inicio;
    await limpar();
  });

  afterAll(async () => {
    await limpar();
    await app.close();
  });

  const server = () => request(app.getHttpServer());

  async function sessao() {
    const res = await server()
      .post('/auth/register')
      .send({ email: 'a@x.com', password: 'senha1234' })
      .expect(201);
    return {
      cookie: (res.headers['set-cookie'] as unknown as string[])[0].split(
        ';',
      )[0],
      userId: res.body.data.id as string,
    };
  }

  const criarPlano = () =>
    prisma.plan.create({
      data: { name: 'Premium', nameKey: 'premium', priceCents: 1990 },
    });

  const assinar = (cookie: string, planId: string) =>
    server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId });

  const criarAssinatura = (
    userId: string,
    planId: string,
    status: 'ACTIVE' | 'CANCELED' | 'EXPIRED',
    currentPeriodEnd: Date,
  ) =>
    prisma.subscription.create({
      data: { userId, planId, priceCents: 1990, status, currentPeriodEnd },
    });

  const umMesDepois = new Date(inicio.getTime() + 30 * 24 * HORA);
  const ontem = new Date(inicio.getTime() - 24 * HORA);

  it('assinatura ACTIVE vigente: 409 e nenhum pedido (CA7)', async () => {
    const { cookie, userId } = await sessao();
    const plan = await criarPlano();
    await criarAssinatura(userId, plan.id, 'ACTIVE', umMesDepois);

    const res = await assinar(cookie, plan.id);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Sua assinatura já está ativa.');
    expect(await prisma.subscriptionOrder.count()).toBe(0);
  });

  it('assinatura CANCELED com período em curso: 409 (CA7)', async () => {
    const { cookie, userId } = await sessao();
    const plan = await criarPlano();
    await criarAssinatura(userId, plan.id, 'CANCELED', umMesDepois);

    const res = await assinar(cookie, plan.id);

    expect(res.status).toBe(409);
    expect(await prisma.subscriptionOrder.count()).toBe(0);
  });

  it('assinatura com período vencido: cria o pedido (201)', async () => {
    const { cookie, userId } = await sessao();
    const plan = await criarPlano();
    await criarAssinatura(userId, plan.id, 'ACTIVE', ontem);

    const res = await assinar(cookie, plan.id);

    expect(res.status).toBe(201);
    expect(await prisma.subscriptionOrder.count()).toBe(1);
  });

  it('pedido pendente no prazo: 200 com o mesmo id e um pedido só (CA8)', async () => {
    const { cookie } = await sessao();
    const plan = await criarPlano();
    const primeiro = await assinar(cookie, plan.id).expect(201);
    agora = new Date(inicio.getTime() + 23 * HORA);

    const res = await assinar(cookie, plan.id);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(primeiro.body.data.id);
    expect(res.body.data.status).toBe('PENDING');
    expect(await prisma.subscriptionOrder.count()).toBe(1);
  });

  it('pedido pendente vencido (+25h): 201 com id novo e o antigo segue PENDING (CA8)', async () => {
    const { cookie } = await sessao();
    const plan = await criarPlano();
    const primeiro = await assinar(cookie, plan.id).expect(201);
    agora = new Date(inicio.getTime() + 25 * HORA);

    const res = await assinar(cookie, plan.id);

    expect(res.status).toBe(201);
    expect(res.body.data.id).not.toBe(primeiro.body.data.id);
    expect(await prisma.subscriptionOrder.count()).toBe(2);
    const antigo = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: primeiro.body.data.id },
    });
    expect(antigo.status).toBe('PENDING');
  });

  it.each(['REFUSED', 'EXPIRED', 'PAID'] as const)(
    'pedido %s de antes não bloqueia',
    async (status) => {
      const { cookie, userId } = await sessao();
      const plan = await criarPlano();
      await prisma.subscriptionOrder.create({
        data: {
          userId,
          planId: plan.id,
          priceCents: 1990,
          status,
          expiresAt: new Date(inicio.getTime() + 12 * HORA),
        },
      });

      const res = await assinar(cookie, plan.id);

      expect(res.status).toBe(201);
      expect(await prisma.subscriptionOrder.count()).toBe(2);
    },
  );

  it('dois POST simultâneos geram um pedido só', async () => {
    const { cookie } = await sessao();
    const plan = await criarPlano();

    const [a, b] = await Promise.all([
      assinar(cookie, plan.id),
      assinar(cookie, plan.id),
    ]);

    expect([a.status, b.status].sort((x, y) => x - y)).toEqual([200, 201]);
    expect(a.body.data.id).toBe(b.body.data.id);
    expect(await prisma.subscriptionOrder.count()).toBe(1);
  });
});
