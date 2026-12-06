import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Clock } from '../src/common/clock.js';
import { configureApp } from '../src/common/setup-app.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('GET /summary: meses anteriores só para o premium (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let category: { id: string; name: string };
  // 15/12/2026 12:00 em Brasília: o mês corrente é dezembro de 2026.
  const now = new Date('2026-12-15T15:00:00.000Z');
  const DIA = 24 * 60 * 60 * 1000;
  const depois = new Date(now.getTime() + 30 * DIA);
  const antes = new Date(now.getTime() - DIA);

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
    category = await prisma.category.findFirstOrThrow({
      where: { ownerId: null },
      orderBy: { name: 'asc' },
    });
  });

  async function limpar() {
    await prisma.purchase.deleteMany();
    await prisma.product.deleteMany();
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

  async function sessao(email: string) {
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

  // Usuário com uma compra de R$ 3,00 em novembro e outra de R$ 5,00 em dezembro.
  async function usuario(
    email: string,
    assinatura?: { status: 'ACTIVE' | 'CANCELED'; currentPeriodEnd: Date },
  ) {
    const { cookie, userId } = await sessao(email);
    if (assinatura) {
      const plan =
        (await prisma.plan.findFirst()) ??
        (await prisma.plan.create({
          data: { name: 'Premium', nameKey: 'premium', priceCents: 1990 },
        }));
      await prisma.subscription.create({
        data: { userId, planId: plan.id, priceCents: 1990, ...assinatura },
      });
    }
    const product = await prisma.product.create({
      data: {
        userId,
        name: 'Arroz',
        normalizedName: 'arroz',
        categoryId: category.id,
      },
    });
    for (const [date, cents] of [
      ['2026-11-10', 300],
      ['2026-12-10', 500],
    ] as const) {
      await prisma.purchase.create({
        data: {
          userId,
          date: new Date(`${date}T00:00:00.000Z`),
          status: 'CONFIRMED',
          confirmedAt: new Date(),
          items: {
            create: [
              {
                productId: product.id,
                quantity: 1,
                packageSize: 1,
                unit: 'KG' as const,
                fullPriceCents: cents,
                discountCents: 0,
              },
            ],
          },
        },
      });
    }
    return cookie;
  }

  const resumo = (cookie: string, month?: string) =>
    server()
      .get('/summary')
      .query(month === undefined ? {} : { month })
      .set('Cookie', cookie);

  it('sem sessão: 401', async () => {
    await server().get('/summary').query({ month: '2026-11' }).expect(401);
  });

  it('gratuito + mês anterior: 403 com convite ao premium e sem dados (CA5)', async () => {
    const cookie = await usuario('a@x.com');

    const res = await resumo(cookie, '2026-11');

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('premium');
    expect(res.body.data).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/totalCents|subtotalCents/);
  });

  it.each([undefined, '2026-12'])(
    'gratuito + mês corrente (%j): 200 (CA5)',
    async (month) => {
      const cookie = await usuario('a@x.com');

      const res = await resumo(cookie, month);

      expect(res.status).toBe(200);
      expect(res.body.data.month).toBe('2026-12');
      expect(res.body.data.totalCents).toBe(500);
    },
  );

  it('premium ACTIVE + mês anterior: 200 no mesmo formato (CA6)', async () => {
    const cookie = await usuario('a@x.com', {
      status: 'ACTIVE',
      currentPeriodEnd: depois,
    });

    const res = await resumo(cookie, '2026-11');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      month: '2026-11',
      totalCents: 300,
      cashDiscountCents: 0,
      categories: [{ name: category.name, subtotalCents: 300 }],
      stores: [{ name: null, subtotalCents: 300 }],
    });
  });

  it('cancelado com período vigente segue premium (CA6)', async () => {
    const cookie = await usuario('a@x.com', {
      status: 'CANCELED',
      currentPeriodEnd: depois,
    });

    const res = await resumo(cookie, '2026-11');

    expect(res.status).toBe(200);
    expect(res.body.data.totalCents).toBe(300);
  });

  it('premium expirado volta a ser barrado (CA5)', async () => {
    const cookie = await usuario('a@x.com', {
      status: 'ACTIVE',
      currentPeriodEnd: antes,
    });

    const res = await resumo(cookie, '2026-11');

    expect(res.status).toBe(403);
    expect(res.body.data).toBeUndefined();
  });

  it('mês futuro segue 400 para gratuito e para premium', async () => {
    const gratuito = await usuario('a@x.com');
    const premium = await usuario('b@x.com', {
      status: 'ACTIVE',
      currentPeriodEnd: depois,
    });

    await resumo(gratuito, '2027-01').expect(400);
    await resumo(premium, '2027-01').expect(400);
  });
});
