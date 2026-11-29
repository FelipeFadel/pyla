import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SubscriptionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  createOrder(data: {
    userId: string;
    planId: string;
    priceCents: number;
    expiresAt: Date;
  }) {
    return this.prisma.subscriptionOrder.create({ data });
  }
}
