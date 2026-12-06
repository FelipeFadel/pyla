import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Clock } from '../src/common/clock.js';
import { configureApp } from '../src/common/setup-app.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface Line {
  name: string | null;
  subtotalCents: number;
}

const byName = (a: Line, b: Line) => (a.name ?? '').localeCompare(b.name ?? '');

describe('GET /summary (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let fixed: { id: string; name: string }[];
  // 15/12/2026 12:00 em Brasília: o mês corrente é dezembro de 2026.
  const now = new Date('2026-12-15T15:00:00.000Z');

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
      take: 2,
    });
  });

  async function limpar() {
    await prisma.purchase.deleteMany();
    await prisma.product.deleteMany();
    await prisma.store.deleteMany();
    await prisma.category.deleteMany({ where: { ownerId: { not: null } } });
    await prisma.user.deleteMany();
  }

  beforeEach(limpar);

  afterAll(async () => {
    // FKs Restrict para User: não deixar sobra para os outros arquivos.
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

  async function produto(userId: string, name: string, categoryId: string) {
    return prisma.product.create({
      data: {
        userId,
        name,
        normalizedName: name.toLowerCase(),
        categoryId,
      },
    });
  }

  async function compra(data: {
    userId: string;
    date: string;
    status?: 'CONFIRMED' | 'DRAFT';
    storeId?: string;
    paidTotalCents?: number;
    items: {
      productId: string;
      quantity: number;
      fullPriceCents: number;
      discountCents?: number;
    }[];
  }) {
    const status = data.status ?? 'CONFIRMED';
    return prisma.purchase.create({
      data: {
        userId: data.userId,
        date: new Date(`${data.date}T00:00:00.000Z`),
        status,
        storeId: data.storeId,
        paidTotalCents: data.paidTotalCents,
        confirmedAt: status === 'CONFIRMED' ? new Date() : null,
        items: {
          create: data.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            packageSize: 1,
            unit: 'KG' as const,
            fullPriceCents: item.fullPriceCents,
            discountCents: item.discountCents ?? 0,
          })),
        },
      },
    });
  }

  const resumo = (cookie: string) =>
    server().get('/summary').set('Cookie', cookie);

  it('sem sessão: 401', async () => {
    await server().get('/summary').expect(401);
  });

  it('sem compras no mês devolve tudo zerado e listas vazias', async () => {
    const { cookie } = await sessao('a@x.com');

    const res = await resumo(cookie);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      month: '2026-12',
      totalCents: 0,
      cashDiscountCents: 0,
      categories: [],
      stores: [],
    });
  });

  it('soma por categoria e por loja, com desconto de caixa negativo e sem rateio (CA1, CA2, CA7, CA8)', async () => {
    const { cookie, userId } = await sessao('a@x.com');
    const [cat1, cat2] = fixed;
    const custom = await prisma.category.create({
      data: { name: 'Pet', ownerId: userId },
    });
    const arroz = await produto(userId, 'Arroz', cat1.id);
    const sabao = await produto(userId, 'Sabão', cat2.id);
    const racao = await produto(userId, 'Ração', custom.id);
    const lojaA = await prisma.store.create({
      data: { userId, name: 'Mercado A', normalizedName: 'mercado a' },
    });
    // itens: 500×2−100 = 900 e 400 → 1300; pago 1200 → desconto de caixa 100.
    await compra({
      userId,
      date: '2026-12-01',
      storeId: lojaA.id,
      paidTotalCents: 1200,
      items: [
        {
          productId: arroz.id,
          quantity: 2,
          fullPriceCents: 500,
          discountCents: 100,
        },
        { productId: sabao.id, quantity: 1, fullPriceCents: 400 },
      ],
    });
    // sem loja e sem total pago.
    await compra({
      userId,
      date: '2026-12-15',
      items: [{ productId: arroz.id, quantity: 1, fullPriceCents: 300 }],
    });
    // categoria personalizada, mesma loja da primeira.
    await compra({
      userId,
      date: '2026-12-10',
      storeId: lojaA.id,
      items: [{ productId: racao.id, quantity: 1, fullPriceCents: 250 }],
    });
    // sem loja de novo: precisa cair na mesma linha de nome nulo.
    await compra({
      userId,
      date: '2026-12-31',
      items: [{ productId: sabao.id, quantity: 1, fullPriceCents: 50 }],
    });

    const res = await resumo(cookie);

    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(data.month).toBe('2026-12');
    expect(data.cashDiscountCents).toBe(-100);
    expect(data.totalCents).toBe(1200 + 300 + 250 + 50);
    expect([...data.categories].sort(byName)).toEqual(
      [
        { name: cat1.name, subtotalCents: 900 + 300 },
        { name: cat2.name, subtotalCents: 400 + 50 },
        { name: 'Pet', subtotalCents: 250 },
      ].sort(byName),
    );
    expect([...data.stores].sort(byName)).toEqual(
      [
        { name: 'Mercado A', subtotalCents: 1300 + 250 },
        { name: null, subtotalCents: 300 + 50 },
      ].sort(byName),
    );
    const sum = (lines: Line[]) =>
      lines.reduce((total, line) => total + line.subtotalCents, 0);
    expect(sum(data.categories) + data.cashDiscountCents).toBe(data.totalCents);
    expect(sum(data.stores) + data.cashDiscountCents).toBe(data.totalCents);
  });

  it('ignora rascunho, compra de outro usuário e compra fora do mês (CA3)', async () => {
    const { cookie, userId } = await sessao('a@x.com');
    const outro = await sessao('b@x.com');
    const [cat1] = fixed;
    const arroz = await produto(userId, 'Arroz', cat1.id);
    const arrozB = await produto(outro.userId, 'Arroz', cat1.id);
    await compra({
      userId,
      date: '2026-12-05',
      items: [{ productId: arroz.id, quantity: 1, fullPriceCents: 700 }],
    });
    await compra({
      userId,
      date: '2026-12-06',
      status: 'DRAFT',
      paidTotalCents: 10,
      items: [{ productId: arroz.id, quantity: 1, fullPriceCents: 9000 }],
    });
    await compra({
      userId: outro.userId,
      date: '2026-12-07',
      paidTotalCents: 10,
      items: [{ productId: arrozB.id, quantity: 1, fullPriceCents: 8000 }],
    });
    await compra({
      userId,
      date: '2026-11-30',
      items: [{ productId: arroz.id, quantity: 1, fullPriceCents: 6000 }],
    });
    await compra({
      userId,
      date: '2027-01-01',
      items: [{ productId: arroz.id, quantity: 1, fullPriceCents: 5000 }],
    });

    const res = await resumo(cookie);

    expect(res.body.data).toEqual({
      month: '2026-12',
      totalCents: 700,
      cashDiscountCents: 0,
      categories: [{ name: cat1.name, subtotalCents: 700 }],
      stores: [{ name: null, subtotalCents: 700 }],
    });
  });
});
