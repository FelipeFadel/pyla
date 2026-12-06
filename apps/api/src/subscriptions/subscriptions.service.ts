import {
  BadGatewayException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import { SubscriptionOrderStatus } from '../generated/prisma/enums.js';
import { PlansService } from '../plans/plans.service.js';
import { UsersService } from '../users/users.service.js';
import type { CreateSubscriptionOrderDto } from './dto/create-subscription-order.dto.js';
import type { PayOrderDto } from './dto/pay-order.dto.js';
import {
  GatewayUnavailableError,
  PaymentGateway,
} from './gateway/payment-gateway.js';
import { isPremium } from './premium.js';
import { SubscriptionsRepository } from './subscriptions.repository.js';

const ORDER_TTL_MS = 24 * 60 * 60 * 1000;
const PAYMENT_DESCRIPTION = 'Assinatura Pyla Premium';
const PAYMENT_EXISTS_RESPONSE = {
  message: 'Já existe um pagamento em andamento ou aprovado para este pedido.',
};

function toOrderResponse(order: {
  id: string;
  planId: string;
  priceCents: number;
  status: SubscriptionOrderStatus;
  expiresAt: Date;
  createdAt: Date;
}) {
  return {
    id: order.id,
    planId: order.planId,
    priceCents: order.priceCents,
    status: order.status,
    expiresAt: order.expiresAt,
    createdAt: order.createdAt,
  };
}

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(
    private readonly repository: SubscriptionsRepository,
    private readonly plansService: PlansService,
    private readonly clock: Clock,
    private readonly gateway: PaymentGateway,
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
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
      order: toOrderResponse(order),
    };
  }

  async getOrder(userId: string, orderId: string) {
    const order = await this.repository.findOrderByIdAndUser(orderId, userId);
    if (!order) {
      throw new NotFoundException({ message: 'Pedido não encontrado.' });
    }
    return toOrderResponse(order);
  }

  // Premium é derivado da assinatura e do instante atual (RN19), nunca guardado.
  async isPremium(userId: string): Promise<boolean> {
    const subscription = await this.repository.findSubscriptionByUser(userId);
    return isPremium(subscription, this.clock.now());
  }

  // A Public Key é pública por natureza; só ela sai daqui.
  getPaymentConfig() {
    return { publicKey: this.config.getOrThrow<string>('PAGAMENTO_PUBLIC_KEY') };
  }

  // TODO #38: um pagamento aprovado vale um período, sem renovação automática.
  async payOrder(userId: string, orderId: string, dto: PayOrderDto) {
    const order = await this.repository.findOrderByIdAndUser(orderId, userId);
    if (!order) {
      throw new NotFoundException({ message: 'Pedido não encontrado.' });
    }
    // Todas as recusas abaixo acontecem antes de qualquer chamada ao gateway.
    if (order.status !== SubscriptionOrderStatus.PENDING) {
      throw new ConflictException({
        message: 'Este pedido não está mais pendente.',
      });
    }
    const now = this.clock.now();
    // Vencido não é alterado aqui: a expiração por job é da #37.
    // TODO #37: pedido vencido não vira EXPIRED; sem tela de "aguardando" nem cancelar.
    if (order.expiresAt.getTime() <= now.getTime()) {
      throw new ConflictException({ message: 'Este pedido está vencido.' });
    }
    if (await this.repository.hasBlockingPayment(order.id)) {
      throw new ConflictException(PAYMENT_EXISTS_RESPONSE);
    }
    // O e-mail do pagador é o da conta logada, nunca o do corpo da requisição.
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException({ message: 'Usuário não encontrado.' });
    }
    if (!(await this.repository.acquirePayLock(order.id, now))) {
      throw new ConflictException({
        message: 'Já existe um pagamento em andamento para este pedido.',
      });
    }
    let recorded = false;
    try {
      // Revalida já com a trava: outra requisição pode ter gravado um pagamento
      // (e liberado a trava) entre a checagem acima e a aquisição. Sem isso
      // haveria cobrança dupla. O finally libera a trava.
      const current = await this.repository.findOrderByIdAndUser(
        order.id,
        userId,
      );
      if (current?.status !== SubscriptionOrderStatus.PENDING) {
        throw new ConflictException({
          message: 'Este pedido não está mais pendente.',
        });
      }
      if (await this.repository.hasBlockingPayment(order.id)) {
        throw new ConflictException(PAYMENT_EXISTS_RESPONSE);
      }
      const attempt =
        (await this.repository.countPaymentsByOrder(order.id)) + 1;
      let result;
      try {
        result = await this.gateway.createCardPayment({
          // O valor é sempre o do pedido, nunca o do cliente.
          amountCents: order.priceCents,
          token: dto.token,
          paymentMethodId: dto.paymentMethodId,
          issuerId: dto.issuerId,
          payer: {
            email: user.email,
            identification: dto.payer.identification,
          },
          orderId: order.id,
          description: PAYMENT_DESCRIPTION,
          idempotencyKey: `${order.id}:${attempt}`,
        });
      } catch (error) {
        // Só a indisponibilidade do gateway vira 502; o pedido segue PENDING e
        // sem Payment, então a nova tentativa reaproveita a mesma chave.
        if (error instanceof GatewayUnavailableError) {
          this.logger.warn(
            `Gateway indisponível no pedido ${order.id}: ${error.message}`,
          );
          throw new BadGatewayException({
            message:
              'Não foi possível falar com o gateway de pagamento. Tente novamente em instantes.',
          });
        }
        throw error;
      }
      // Recusado: o pedido vira REFUSED junto com a gravação do pagamento.
      // Aprovado ou em análise: o pedido segue PENDING. Quem concede premium é
      // a confirmação assíncrona do gateway (#8), não esta resposta.
      // A gravação também libera a trava de pagamento.
      const orderStatus = await this.repository.recordPayment({
        orderId: order.id,
        gatewayPaymentId: result.gatewayPaymentId,
        status: result.status,
        statusDetail: result.statusDetail,
        amountCents: order.priceCents,
      });
      recorded = true;
      return {
        orderId: order.id,
        orderStatus,
        paymentStatus: result.status,
      };
    } finally {
      // Falha do gateway ou da gravação: libera para o usuário tentar de novo.
      if (!recorded) await this.releasePayLockSafely(order.id);
    }
  }

  // A falha ao liberar a trava não pode mascarar o erro original: só registra.
  private async releasePayLockSafely(orderId: string) {
    try {
      await this.repository.releasePayLock(orderId);
    } catch (error) {
      this.logger.error(
        `Falha ao liberar a trava de pagamento do pedido ${orderId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
