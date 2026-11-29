import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Clock } from '../src/common/clock.js';
import { configureApp } from '../src/common/setup-app.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('POST /subscription-orders (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  // Relógio fixo: o prazo de 24h não depende do dia em que a suíte roda.
  const now = new Date('2026-03-10T12:00:00.000Z');

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, PrismaModule],
    })
      .overrideProvider(Clock)
      .useValue({ now: () => now })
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

  beforeEach(limpar);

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

  const criarPlano = (name: string, priceCents: number, active = true) =>
    prisma.plan.create({
      data: { name, nameKey: name.toLowerCase(), priceCents, active },
    });

  it('cria o pedido pendente com o preço do plano e prazo de 24h (CA2)', async () => {
    const { cookie, userId } = await sessao();
    const plan = await criarPlano('Premium', 1990);

    const res = await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId: plan.id });

    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: expect.any(String),
      planId: plan.id,
      priceCents: 1990,
      status: 'PENDING',
      expiresAt: '2026-03-11T12:00:00.000Z',
      createdAt: expect.any(String),
    });
    const saved = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: res.body.data.id },
    });
    expect(saved.userId).toBe(userId);
    expect(saved.status).toBe('PENDING');
  });

  it('mudar o preço do plano depois não altera o pedido', async () => {
    const { cookie } = await sessao();
    const plan = await criarPlano('Premium', 1990);
    const res = await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId: plan.id })
      .expect(201);

    await prisma.plan.update({
      where: { id: plan.id },
      data: { priceCents: 5000 },
    });

    const saved = await prisma.subscriptionOrder.findUniqueOrThrow({
      where: { id: res.body.data.id },
    });
    expect(saved.priceCents).toBe(1990);
  });

  it('plano inativo: 404', async () => {
    const { cookie } = await sessao();
    const plan = await criarPlano('Premium', 1990, false);

    const res = await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId: plan.id });

    expect(res.status).toBe(404);
    expect(await prisma.subscriptionOrder.count()).toBe(0);
  });

  it('plano inexistente: 404', async () => {
    const { cookie } = await sessao();

    const res = await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId: '3f2b8c1e-5d4a-4b6e-9a7c-1d2e3f4a5b6c' });

    expect(res.status).toBe(404);
  });

  it('planId ausente ou campo extra: 400', async () => {
    const { cookie } = await sessao();
    const plan = await criarPlano('Premium', 1990);

    await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({})
      .expect(400);
    await server()
      .post('/subscription-orders')
      .set('Cookie', cookie)
      .send({ planId: plan.id, priceCents: 1 })
      .expect(400);
  });

  it('sem sessão: 401', async () => {
    const res = await server().post('/subscription-orders').send({});

    expect(res.status).toBe(401);
  });
});
