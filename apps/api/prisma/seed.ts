// Dados padrão de desenvolvimento: um admin, um usuário comum e um plano.
// Idempotente: pode rodar quantas vezes quiser (npx prisma db seed).
// A senha padrão é só para ambiente local; troque com SEED_PASSWORD.
import 'dotenv/config';
import { hash } from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const BCRYPT_ROUNDS = 12;
const password = process.env['SEED_PASSWORD'] ?? 'Pyla@1234';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }),
});

async function main(): Promise<void> {
  const passwordHash = await hash(password, BCRYPT_ROUNDS);

  // update vazio: não sobrescreve senha nem papel de quem já existe.
  await prisma.user.upsert({
    where: { email: 'admin@pyla.com' },
    update: {},
    create: { email: 'admin@pyla.com', passwordHash, role: 'ADMIN' },
  });
  await prisma.user.upsert({
    where: { email: 'user@pyla.com' },
    update: {},
    create: { email: 'user@pyla.com', passwordHash, role: 'CUSTOMER' },
  });

  await prisma.plan.upsert({
    where: { nameKey: 'premium mensal' },
    update: {},
    create: { name: 'Premium mensal', nameKey: 'premium mensal', priceCents: 1990 },
  });
}

main()
  .then(() => console.log('Seed ok: admin@pyla.com, user@pyla.com e o plano Premium mensal.'))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
