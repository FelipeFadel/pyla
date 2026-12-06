// Seed do usuário de teste (user@pyla.com). Idempotente: rodar de novo não
// duplica lojas, produtos nem compras. Roda com `npm run seed`.
// Exige SEED_USER_PASSWORD no ambiente: sem ela o seed para antes de escrever.
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcrypt';
import { dateInSaoPaulo } from '../src/common/clock.js';
import { normalizeName } from '../src/common/normalize-name.js';
import {
  Prisma,
  PrismaClient,
  PurchaseStatus,
  Role,
} from '../src/generated/prisma/client.js';
import {
  buildPurchasePlan,
  PRODUCTS,
  STORE_NAMES,
  type PlannedPurchase,
} from './seed-data.js';

const USER_EMAIL = 'user@pyla.com';
const BCRYPT_ROUNDS = 12;

interface UserSeedResult {
  userId: string;
  userCreated: boolean;
  storesCreated: number;
  productsCreated: number;
  storeIdByName: Map<string, string>;
  productIdByName: Map<string, string>;
}

interface SeedSummary {
  userCreated: boolean;
  storesCreated: number;
  productsCreated: number;
  purchasesSkipped: boolean;
  confirmedByMonth: Record<string, number>;
  drafts: number;
}

function requireDatabaseUrl(): string {
  const url = process.env['DATABASE_URL'];
  if (!url) throw new Error('DATABASE_URL não definida.');
  return url;
}

// A senha do usuário de teste vem só do ambiente: nunca fica no código.
// Lança antes de qualquer escrita, sem exibir o valor.
function requireSeedPassword(): string {
  const password = process.env['SEED_USER_PASSWORD'];
  if (!password || password.trim() === '') {
    throw new Error(
      'SEED_USER_PASSWORD não definida: defina essa variável de ambiente com a senha do user@pyla.com e rode o seed de novo. Nenhuma alteração foi feita no banco.',
    );
  }
  return password;
}

function requireValue<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Registro fixo ausente: ${what}`);
  return value;
}

async function seedUser(
  tx: Prisma.TransactionClient,
  passwordHash: string,
): Promise<UserSeedResult> {
  // 1. Usuário: cria se não existir; a senha de teste é sempre gravada.
  const existing = await tx.user.findUnique({ where: { email: USER_EMAIL } });
  const user = existing
    ? await tx.user.update({ where: { id: existing.id }, data: { passwordHash } })
    : await tx.user.create({
        data: { email: USER_EMAIL, passwordHash, role: Role.CUSTOMER },
      });

  // 2. Lojas: unicidade por usuário + nome normalizado.
  const storeResult = await tx.store.createMany({
    data: STORE_NAMES.map((name) => ({
      userId: user.id,
      name,
      normalizedName: normalizeName(name),
    })),
    skipDuplicates: true,
  });
  const stores = await tx.store.findMany({ where: { userId: user.id } });
  const storeIdByName = new Map(stores.map((s) => [s.normalizedName, s.id]));

  // 4. Produtos: categoria fixa do sistema (ownerId nulo), nunca cria categoria.
  const categories = await tx.category.findMany({ where: { ownerId: null } });
  const categoryIdByName = new Map(categories.map((c) => [c.name, c.id]));
  const productResult = await tx.product.createMany({
    data: PRODUCTS.map((product) => ({
      userId: user.id,
      name: product.name,
      normalizedName: normalizeName(product.name),
      categoryId: requireValue(
        categoryIdByName.get(product.categoryName),
        `categoria "${product.categoryName}"`,
      ),
    })),
    skipDuplicates: true,
  });
  const products = await tx.product.findMany({ where: { userId: user.id } });
  const productIdByName = new Map(
    products.map((p) => [p.normalizedName, p.id]),
  );

  return {
    userId: user.id,
    userCreated: !existing,
    storesCreated: storeResult.count,
    productsCreated: productResult.count,
    storeIdByName,
    productIdByName,
  };
}

async function seedPurchases(
  tx: Prisma.TransactionClient,
  userId: string,
  storeIdByName: Map<string, string>,
  productIdByName: Map<string, string>,
  plan: PlannedPurchase[],
): Promise<Pick<SeedSummary, 'confirmedByMonth' | 'drafts'>> {
  const confirmedByMonth: Record<string, number> = {};
  let drafts = 0;

  for (const planned of plan) {
    const confirmed = planned.status === 'CONFIRMED';
    await tx.purchase.create({
      data: {
        userId,
        storeId: planned.storeName
          ? requireValue(
              storeIdByName.get(normalizeName(planned.storeName)),
              `loja "${planned.storeName}"`,
            )
          : null,
        date: new Date(`${planned.date}T00:00:00.000Z`),
        status: confirmed ? PurchaseStatus.CONFIRMED : PurchaseStatus.DRAFT,
        paidTotalCents: planned.paidTotalCents,
        confirmedAt: confirmed
          ? new Date(`${planned.date}T12:00:00-03:00`)
          : null,
        items: {
          create: planned.items.map((item) => ({
            productId: requireValue(
              productIdByName.get(normalizeName(item.productName)),
              `produto "${item.productName}"`,
            ),
            quantity: item.quantity.toFixed(3),
            packageSize: Number(item.packageSize).toFixed(3),
            unit: item.unit,
            fullPriceCents: item.fullPriceCents,
            discountCents: item.discountCents,
          })),
        },
      },
    });
    if (confirmed) {
      const month = planned.date.slice(0, 7);
      confirmedByMonth[month] = (confirmedByMonth[month] ?? 0) + 1;
    } else {
      drafts += 1;
    }
  }

  return { confirmedByMonth, drafts };
}

async function main(): Promise<void> {
  const connectionString = requireDatabaseUrl();
  const password = requireSeedPassword();
  // Hash antes da transação: bcrypt com custo 12 é lento e não deve segurar locks.
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    const summary = await prisma.$transaction(
      async (tx) => {
        const base = await seedUser(tx, passwordHash);

        // 5. Compras: só se o usuário ainda não tiver nenhuma (inclui rascunhos).
        const purchaseCount = await tx.purchase.count({
          where: { userId: base.userId },
        });
        const purchasesSkipped = purchaseCount > 0;
        const purchases = purchasesSkipped
          ? { confirmedByMonth: {}, drafts: 0 }
          : await seedPurchases(
              tx,
              base.userId,
              base.storeIdByName,
              base.productIdByName,
              buildPurchasePlan(dateInSaoPaulo(new Date())),
            );

        return {
          userCreated: base.userCreated,
          storesCreated: base.storesCreated,
          productsCreated: base.productsCreated,
          purchasesSkipped,
          ...purchases,
        } satisfies SeedSummary;
      },
      { timeout: 60_000 },
    );

    printSummary(summary);
  } finally {
    await prisma.$disconnect();
  }
}

function printSummary(summary: SeedSummary): void {
  const months = Object.keys(summary.confirmedByMonth).sort();
  const confirmedTotal = months.reduce(
    (total, month) => total + summary.confirmedByMonth[month]!,
    0,
  );
  console.log(`Usuário ${USER_EMAIL}: ${summary.userCreated ? 'criado' : 'já existia'} (senha de teste redefinida).`);
  console.log(`Lojas criadas nesta execução: ${summary.storesCreated}.`);
  console.log(`Produtos criados nesta execução: ${summary.productsCreated}.`);
  if (summary.purchasesSkipped) {
    console.log('Compras: o usuário já tinha compras; nada foi criado.');
  } else {
    const detail = months.map((m) => `${m}: ${summary.confirmedByMonth[m]}`).join(', ');
    console.log(`Compras confirmadas criadas: ${confirmedTotal} (${detail}).`);
    console.log(`Rascunhos criados: ${summary.drafts}.`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
