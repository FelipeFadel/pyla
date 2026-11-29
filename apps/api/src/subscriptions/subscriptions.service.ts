import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { PlansService } from '../plans/plans.service.js';
import type { CreateSubscriptionOrderDto } from './dto/create-subscription-order.dto.js';
import type { PayOrderDto } from './dto/pay-order.dto.js';
import { PaymentGateway } from './gateway/payment-gateway.js';
import { SubscriptionsRepository } from './subscriptions.repository.js';

const ORDER_TTL_MS = 24 * 60 * 60 * 1000;
const PAYMENT_DESCRIPTION = 'Assinatura Pyla Premium';

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly repository: SubscriptionsRepository,
    private readonly plansService: PlansService,
    private readonly clock: Clock,
    private readonly gateway: PaymentGateway,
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

  async payOrder(userId: string, orderId: string, dto: PayOrderDto) {
    const order = await this.repository.findOrderByIdAndUser(orderId, userId);
    if (!order) {
      throw new NotFoundException({ message: 'Pedido não encontrado.' });
    }
    const attempt = (await this.repository.countPaymentsByOrder(order.id)) + 1;
    const result = await this.gateway.createCardPayment({
      // O valor é sempre o do pedido, nunca o do cliente.
      amountCents: order.priceCents,
      token: dto.token,
      paymentMethodId: dto.paymentMethodId,
      issuerId: dto.issuerId,
      payer: dto.payer,
      orderId: order.id,
      description: PAYMENT_DESCRIPTION,
      idempotencyKey: `${order.id}:${attempt}`,
    });
    // Recusado: o pedido vira REFUSED junto com a gravação do pagamento.
    // Aprovado ou em análise: o pedido segue PENDING. Quem concede premium é
    // a confirmação assíncrona do gateway (#8), não esta resposta.
    const orderStatus = await this.repository.recordPayment({
      orderId: order.id,
      gatewayPaymentId: result.gatewayPaymentId,
      status: result.status,
      statusDetail: result.statusDetail,
      amountCents: order.priceCents,
    });
    return {
      orderId: order.id,
      orderStatus,
      paymentStatus: result.status,
    };
  }
}
