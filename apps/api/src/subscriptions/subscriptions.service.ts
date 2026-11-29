import { ConflictException, Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { PlansService } from '../plans/plans.service.js';
import type { CreateSubscriptionOrderDto } from './dto/create-subscription-order.dto.js';
import { SubscriptionsRepository } from './subscriptions.repository.js';

const ORDER_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly repository: SubscriptionsRepository,
    private readonly plansService: PlansService,
    private readonly clock: Clock,
  ) {}

  async createOrder(userId: string, dto: CreateSubscriptionOrderDto) {
    const plan = await this.plansService.findActiveById(dto.planId);
    const now = this.clock.now();
    // O preço é copiado do plano agora: mudanças futuras não afetam o pedido.
    const result = await this.repository.openOrder(
      {
        userId,
        planId: plan.id,
        priceCents: plan.priceCents,
        expiresAt: new Date(now.getTime() + ORDER_TTL_MS),
      },
      now,
    );
    if (result.outcome === 'ALREADY_PREMIUM') {
      throw new ConflictException({ message: 'Sua assinatura já está ativa.' });
    }
    const { order } = result;
    return {
      // created: true vira 201; false (pedido pendente já existente) vira 200.
      created: result.outcome === 'CREATED',
      order: {
        id: order.id,
        planId: order.planId,
        priceCents: order.priceCents,
        status: order.status,
        expiresAt: order.expiresAt,
        createdAt: order.createdAt,
      },
    };
  }
}
