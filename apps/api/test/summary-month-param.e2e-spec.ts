import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Clock } from '../src/common/clock.js';
import { configureApp } from '../src/common/setup-app.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('GET /summary?month (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let fixed: { id: string; name: string }[];
  // 15/12/2026 12:00 em Brasília: o mês corrente é dezembro de 2026.
  let now = new Date('2026-12-15T15:00:00.000Z');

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
    fixed = await prisma.category.findMany({
      where: { ownerId: null },
      orderBy: { name: 'asc' },
      take: 3,
    });
  });

  async function limpar() {
    await prisma.purchase.deleteMany();
    await prisma.product.deleteMany();
    await prisma.store.deleteMany();
    await prisma.category.deleteMany({ where: { ownerId: { not: null } } });
    await prisma.subscription.deleteMany();
    await prisma.plan.deleteMany();
    await prisma.user.deleteMany();
  }

  beforeEach(async () => {
    now = new Date('2026-12-15T15:00:00.000Z');
    await limpar();
  });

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

  // Mês anterior é do premium (CA5): estes testes leem meses passados.
  async function tornarPremium(userId: string) {
    const plan = await prisma.plan.create({
      data: { name: 'Premium', nameKey: 'premium', priceCents: 1990 },
    });
    await prisma.subscription.create({
      data: {
        userId,
        planId: plan.id,
        priceCents: 1990,
        status: 'ACTIVE',
        currentPeriodEnd: new Date('2027-01-15T15:00:00.000Z'),
      },
    });
  }

  async function produto(userId: string, name: string, categoryId: string) {
    return prisma.product.create({
      data: { userId, name, normalizedName: name.toLowerCase(), categoryId },
    });
  }

  async function loja(userId: string, name: string) {
    return prisma.store.create({
      data: { userId, name, normalizedName: name.toLowerCase() },
    });
  }

  async function compra(data: {
    userId: string;
    date: string;
    productId: string;
    storeId?: string;
    fullPriceCents?: number;
  }) {
    return prisma.purchase.create({
      data: {
        userId: data.userId,
        date: new Date(`${data.date}T00:00:00.000Z`),
        status: 'CONFIRMED',
        storeId: data.storeId,
        confirmedAt: new Date(),
        items: {
          create: [
            {
              productId: data.productId,
              quantity: 1,
              packageSize: 1,
              unit: 'KG' as const,
              fullPriceCents: data.fullPriceCents ?? 100,
              discountCents: 0,
            },
          ],
        },
      },
    });
  }

  const resumo = (cookie: string, month?: string) =>
    server()
      .get('/summary')
      .query(month === undefined ? {} : { month })
      .set('Cookie', cookie);

  it('ordena categorias e lojas pela data da compra mais recente, com empate pelo nome (CA9)', async () => {
    const { cookie, userId } = await sessao('a@x.com');
    const [c1, c2, c3] = fixed;
    const p1 = await produto(userId, 'P1', c1.id);
    const p2 = await produto(userId, 'P2', c2.id);
    const p3 = await produto(userId, 'P3', c3.id);
    const lojaB = await loja(userId, 'Loja B');
    const lojaA = await loja(userId, 'Loja A');
    const lojaC = await loja(userId, 'Loja C');
    // c1: última compra dia 20 (a mais recente) -> primeira.
    await compra({
      userId,
      date: '2026-12-02',
      productId: p1.id,
      storeId: lojaB.id,
    });
    await compra({
      userId,
      date: '2026-12-20',
      productId: p1.id,
      storeId: lojaB.id,
    });
    // c2 e c3 empatam no dia 10 -> pelo nome; c2 vem antes de c3 (nome crescente).
    await compra({
      userId,
      date: '2026-12-10',
      productId: p3.id,
      storeId: lojaC.id,
    });
    await compra({
      userId,
      date: '2026-12-10',
      productId: p2.id,
      storeId: lojaA.id,
    });
    // sem loja, dia 25: a loja ausente entra pela sua data e fica primeiro.
    await compra({ userId, date: '2026-12-25', productId: p2.id });

    const res = await resumo(cookie);

    expect(res.status).toBe(200);
    // c2 tem compra no dia 25 (sem loja), então c2 lidera; depois c1 (20); c3 (10).
    expect(
      res.body.data.categories.map((l: { name: string }) => l.name),
    ).toEqual([c2.name, c1.name, c3.name]);
    // null (25), Loja B (20), e empate dia 10: Loja A antes de Loja C.
    expect(
      res.body.data.stores.map((l: { name: string | null }) => l.name),
    ).toEqual([null, 'Loja B', 'Loja A', 'Loja C']);
  });

  it('uma compra de 31/08 e outra de 01/09 aparecem só no mês de cada uma (CA10)', async () => {
    const { cookie, userId } = await sessao('a@x.com');
    await tornarPremium(userId);
    const [c1, c2] = fixed;
    const p1 = await produto(userId, 'P1', c1.id);
    const p2 = await produto(userId, 'P2', c2.id);
    await compra({
      userId,
      date: '2026-08-31',
      productId: p1.id,
      fullPriceCents: 300,
    });
    await compra({
      userId,
      date: '2026-09-01',
      productId: p2.id,
      fullPriceCents: 500,
    });

    const agosto = await resumo(cookie, '2026-08');
    const setembro = await resumo(cookie, '2026-09');

    expect(agosto.status).toBe(200);
    expect(agosto.body.data.month).toBe('2026-08');
    expect(agosto.body.data.totalCents).toBe(300);
    expect(agosto.body.data.categories).toEqual([
      { name: c1.name, subtotalCents: 300 },
    ]);
    expect(setembro.body.data.month).toBe('2026-09');
    expect(setembro.body.data.totalCents).toBe(500);
    expect(setembro.body.data.categories).toEqual([
      { name: c2.name, subtotalCents: 500 },
    ]);
  });

  it('o mês corrente vem do fuso de Brasília, mesmo com o servidor já em outro mês em UTC (CA10)', async () => {
    const { cookie, userId } = await sessao('a@x.com');
    const [c1, c2] = fixed;
    const p1 = await produto(userId, 'P1', c1.id);
    const p2 = await produto(userId, 'P2', c2.id);
    await compra({
      userId,
      date: '2026-08-31',
      productId: p1.id,
      fullPriceCents: 300,
    });
    await compra({
      userId,
      date: '2026-09-01',
      productId: p2.id,
      fullPriceCents: 500,
    });
    // 01/09 01:00 UTC ainda é 31/08 22:00 em Brasília.
    now = new Date('2026-09-01T01:00:00.000Z');

    const res = await resumo(cookie);

    expect(res.body.data.month).toBe('2026-08');
    expect(res.body.data.totalCents).toBe(300);
    // E setembro, que em UTC já começou, ainda é futuro em Brasília.
    await resumo(cookie, '2026-09').expect(400);
  });

  it.each(['2026-13', '2026-1', '2026-00', 'abc', '2026-12-01', '', '26-12'])(
    'month mal formado (%j): 400 com mensagem (CA11)',
    async (month) => {
      const { cookie } = await sessao('a@x.com');

      const res = await resumo(cookie, month);

      expect(res.status).toBe(400);
      expect(res.body.message).toEqual(expect.any(String));
    },
  );

  it('month futuro: 400 com mensagem (CA11)', async () => {
    const { cookie } = await sessao('a@x.com');

    const res = await resumo(cookie, '2027-01');

    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(expect.any(String));
  });

  it('month passado e o corrente: 200', async () => {
    const { cookie, userId } = await sessao('a@x.com');
    await tornarPremium(userId);

    await resumo(cookie, '2026-11').expect(200);
    const atual = await resumo(cookie, '2026-12');
    expect(atual.status).toBe(200);
    expect(atual.body.data.month).toBe('2026-12');
  });
});
