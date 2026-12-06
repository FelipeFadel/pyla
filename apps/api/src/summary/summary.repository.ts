import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SummaryRepository {
  constructor(private readonly prisma: PrismaService) {}

  // RN07 e RN21: só compras CONFIRMED do próprio usuário. O intervalo é por
  // data (Purchase.date é @db.Date): de `from` inclusive até `before` exclusive.
  findConfirmedInRange(userId: string, from: Date, before: Date) {
    return this.prisma.purchase.findMany({
      where: {
        userId,
        status: 'CONFIRMED',
        date: { gte: from, lt: before },
      },
      select: {
        date: true,
        paidTotalCents: true,
        store: { select: { name: true } },
        items: {
          select: {
            quantity: true,
            fullPriceCents: true,
            discountCents: true,
            product: { select: { category: { select: { name: true } } } },
          },
        },
      },
    });
  }
}
