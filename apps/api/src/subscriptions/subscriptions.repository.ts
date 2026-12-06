import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import {
  SubscriptionOrderStatus,
  SubscriptionStatus,
} from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { canAdvancePayment, canTransitionOrder } from './payment-state.js';
import { isPremium } from './premium.js';

export interface NewOrderData {
  userId: string;
  planId: string;
  priceCents: number;
  expiresAt: Date;
}

export interface NewPaymentData {
  orderId: string;
  gatewayPaymentId: string;
  status: string;
  statusDetail?: string;
  amountCents: number;
}

export interface PaymentSnapshot {
  orderId: string;
  gatewayPaymentId: string;
  status: string;
  statusDetail?: string;
  amountCents: number;
}

export interface NewWebhookEventData {
  type: string;
  gatewayPaymentId?: string;
  signatureValid: boolean;
  payload: Prisma.InputJsonValue;
  outcome: string;
}

// Resultado de aplicar um pagamento consultado no gateway. É também o outcome
// gravado no WebhookEvent (junto com os de assinatura e de gateway fora).
export type PaymentOutcome =
  | 'ACTIVATED'
  | 'REFUSED'
  | 'PENDING'
  | 'CANCELED_AT_PERIOD_END'
  | 'IGNORED'
  | 'UNKNOWN_ORDER'
  | 'DIVERGENT';

// Resultado da tentativa de abrir um pedido (RN17).
export type OpenOrderResult =
  | { outcome: 'ALREADY_PREMIUM' }
  | { outcome: 'EXISTING'; order: Prisma.SubscriptionOrderGetPayload<object> }
  | { outcome: 'CREATED'; order: Prisma.SubscriptionOrderGetPayload<object> };

// Tentativas extras quando a transação Serializable perde a corrida.
const MAX_ATTEMPTS = 3;
const SERIALIZATION_CONFLICT = 'P2034';

// Maior que o timeout de 10 s do gateway.
const PAY_LOCK_WINDOW_MS = 30_000;
const BLOCKING_PAYMENT_STATUSES = ['approved', 'in_process'];

@Injectable()
export class SubscriptionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Pedido do usuário dono (RN21): de outro usuário, devolve null.
  findOrderByIdAndUser(id: string, userId: string) {
    return this.prisma.subscriptionOrder.findFirst({ where: { id, userId } });
  }

  // Assinatura do próprio usuário (RN21): uma por usuário; null se nunca assinou.
  findSubscriptionByUser(userId: string) {
    return this.prisma.subscription.findUnique({ where: { userId } });
  }

  // Todo evento recebido fica gravado, inclusive o de assinatura inválida.
  async recordWebhookEvent(data: NewWebhookEventData): Promise<void> {
    await this.prisma.webhookEvent.create({ data });
  }

  // Pagamento aprovado no gateway, numa transação: grava o Payment (cria se não
  // existir, ligando pelo external_reference), passa o pedido de PENDING para
  // PAID e, só se essa passagem aconteceu agora, ativa a assinatura do usuário.
  // O updateMany condicional é o que garante o efeito uma única vez (RN18).
  // O valor que vale é o do pedido: se o pago não bate com order.priceCents,
  // nada é gravado (nem o Payment, para um valor divergente não parecer
  // legítimo) e devolve DIVERGENT. A comparação usa o pedido lido na própria
  // transação, antes do updateMany.
  // Devolve ACTIVATED se houve efeito, UNKNOWN_ORDER se o pedido não existe e
  // IGNORED se não estava mais pendente.
  applyApprovedPayment(data: {
    orderId: string;
    gatewayPaymentId: string;
    status: string;
    statusDetail?: string;
    amountCents: number;
    periodEnd: Date;
  }): Promise<'ACTIVATED' | 'IGNORED' | 'UNKNOWN_ORDER' | 'DIVERGENT'> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.subscriptionOrder.findUnique({
        where: { id: data.orderId },
      });
      if (!order) return 'UNKNOWN_ORDER';
      if (data.amountCents !== order.priceCents) return 'DIVERGENT';

      await this.savePayment(tx, order.id, data);

      if (!canTransitionOrder(order.status, SubscriptionOrderStatus.PAID)) {
        return 'IGNORED';
      }
      const { count } = await tx.subscriptionOrder.updateMany({
        where: { id: order.id, status: SubscriptionOrderStatus.PENDING },
        data: { status: SubscriptionOrderStatus.PAID },
      });
      if (count !== 1) return 'IGNORED';

      // Plano e preço vêm do pedido, nunca do gateway. A linha da pessoa é
      // reaproveitada (vencida, cancelada ou expirada): uma só por usuário.
      const subscription = {
        planId: order.planId,
        priceCents: order.priceCents,
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: data.periodEnd,
        cancelAtPeriodEnd: false,
      };
      await tx.subscription.upsert({
        where: { userId: order.userId },
        create: { userId: order.userId, ...subscription },
        update: subscription,
      });
      return 'ACTIVATED';
    });
  }

  // Pagamento recusado ou cancelado no gateway: grava o Payment e, só se o
  // pedido ainda estava PENDING, passa para REFUSED (a pessoa segue gratuita).
  applyRefusedPayment(data: PaymentSnapshot): Promise<'REFUSED' | 'IGNORED' | 'UNKNOWN_ORDER'> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.subscriptionOrder.findUnique({
        where: { id: data.orderId },
      });
      if (!order) return 'UNKNOWN_ORDER';
      await this.savePayment(tx, order.id, data);

      if (!canTransitionOrder(order.status, SubscriptionOrderStatus.REFUSED)) {
        return 'IGNORED';
      }
      const { count } = await tx.subscriptionOrder.updateMany({
        where: { id: order.id, status: SubscriptionOrderStatus.PENDING },
        data: { status: SubscriptionOrderStatus.REFUSED },
      });
      return count === 1 ? 'REFUSED' : 'IGNORED';
    });
  }

  // Pagamento em análise: só registra o Payment. Pedido e assinatura intactos.
  // PENDING se o pedido segue pendente; IGNORED se já foi decidido.
  applyPendingPayment(data: PaymentSnapshot): Promise<'PENDING' | 'IGNORED' | 'UNKNOWN_ORDER'> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.subscriptionOrder.findUnique({
        where: { id: data.orderId },
      });
      if (!order) return 'UNKNOWN_ORDER';
      await this.savePayment(tx, order.id, data);
      return order.status === SubscriptionOrderStatus.PENDING
        ? 'PENDING'
        : 'IGNORED';
    });
  }

  // Estorno ou contestação de um pagamento que o Pyla já tinha como aprovado: a
  // assinatura do usuário do pedido não renova (CANCELED, cancelAtPeriodEnd) e o
  // período já pago é mantido (RN19). O pedido segue PAID. O updateMany sobre o
  // Payment approved faz o efeito valer uma só vez.
  applyReversedPayment(data: {
    orderId: string;
    gatewayPaymentId: string;
    status: string;
    statusDetail?: string;
  }): Promise<'CANCELED_AT_PERIOD_END' | 'IGNORED' | 'UNKNOWN_ORDER'> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.subscriptionOrder.findUnique({
        where: { id: data.orderId },
      });
      if (!order) return 'UNKNOWN_ORDER';
      if (order.status !== SubscriptionOrderStatus.PAID) {
        return 'IGNORED';
      }
      const { count } = await tx.payment.updateMany({
        where: {
          orderId: order.id,
          gatewayPaymentId: data.gatewayPaymentId,
          status: 'approved',
        },
        data: { status: data.status, statusDetail: data.statusDetail },
      });
      if (count !== 1) return 'IGNORED';

      const subscription = await tx.subscription.updateMany({
        where: { userId: order.userId },
        data: {
          status: SubscriptionStatus.CANCELED,
          cancelAtPeriodEnd: true,
        },
      });
      return subscription.count === 1 ? 'CANCELED_AT_PERIOD_END' : 'IGNORED';
    });
  }

  // INSERT ... ON CONFLICT DO NOTHING: quem grava o mesmo pagamento (duas
  // notificações, ou a notificação e a resposta da cobrança) não estoura a
  // unicidade (um P2002 abortaria a transação toda). Quem perde a corrida
  // espera a outra gravar e lê o Payment dela. O status só avança.
  private async savePayment(
    tx: Prisma.TransactionClient,
    orderId: string,
    data: Omit<PaymentSnapshot, 'orderId'>,
  ): Promise<void> {
    await tx.payment.createMany({
      data: {
        orderId,
        gatewayPaymentId: data.gatewayPaymentId,
        status: data.status,
        statusDetail: data.statusDetail,
        amountCents: data.amountCents,
      },
      skipDuplicates: true,
    });
    const payment = await tx.payment.findUniqueOrThrow({
      where: { gatewayPaymentId: data.gatewayPaymentId },
    });
    if (canAdvancePayment(payment.status, data.status)) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: data.status, statusDetail: data.statusDetail },
      });
    }
  }

  countPaymentsByOrder(orderId: string) {
    return this.prisma.payment.count({ where: { orderId } });
  }

  // Há pagamento que bloqueia novo pagamento: aprovado ou em análise.
  async hasBlockingPayment(orderId: string): Promise<boolean> {
    const count = await this.prisma.payment.count({
      where: { orderId, status: { in: BLOCKING_PAYMENT_STATUSES } },
    });
    return count > 0;
  }

  // Trava otimista atômica: só uma requisição por vez paga o mesmo pedido.
  // Passada a janela, a trava de um processo que morreu é ignorada.
  // Devolve false se outra requisição já está pagando.
  async acquirePayLock(orderId: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.subscriptionOrder.updateMany({
      where: {
        id: orderId,
        status: SubscriptionOrderStatus.PENDING,
        OR: [
          { payingSince: null },
          { payingSince: { lt: new Date(now.getTime() - PAY_LOCK_WINDOW_MS) } },
        ],
      },
      data: { payingSince: now },
    });
    return count > 0;
  }

  async releasePayLock(orderId: string): Promise<void> {
    await this.prisma.subscriptionOrder.updateMany({
      where: { id: orderId },
      data: { payingSince: null },
    });
  }

  // Grava o pagamento e, se o gateway recusou, passa o pedido de PENDING para
  // REFUSED, na mesma transação. A atualização é condicional ao status atual:
  // pedido em estado final não volta. Devolve o status do pedido após a gravação.
  // O webhook pode ter gravado este pagamento antes de a cobrança responder.
  async recordPayment(data: NewPaymentData): Promise<SubscriptionOrderStatus> {
    return this.prisma.$transaction(async (tx) => {
      await this.savePayment(tx, data.orderId, data);
      // Libera a trava de pagamento junto com a gravação.
      await tx.subscriptionOrder.updateMany({
        where: { id: data.orderId },
        data: { payingSince: null },
      });
      if (data.status === 'rejected') {
        await tx.subscriptionOrder.updateMany({
          where: { id: data.orderId, status: SubscriptionOrderStatus.PENDING },
          data: { status: SubscriptionOrderStatus.REFUSED },
        });
      }
      const order = await tx.subscriptionOrder.findUniqueOrThrow({
        where: { id: data.orderId },
      });
      return order.status;
    });
  }

  // Verifica assinatura vigente e pedido pendente e cria o pedido, tudo numa
  // transação Serializable: dois cliques simultâneos não geram dois pedidos.
  // Em conflito de serialização, repete: a nova leitura já enxerga o pedido
  // que o outro pedido criou.
  // TODO #37: pedido vencido não vira EXPIRED no banco, só deixa de bloquear
  // pedido novo; sem tela de "aguardando" nem cancelar.
  async openOrder(data: NewOrderData, now: Date): Promise<OpenOrderResult> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const subscription = await tx.subscription.findUnique({
              where: { userId: data.userId },
            });
            if (isPremium(subscription, now)) {
              return { outcome: 'ALREADY_PREMIUM' } as const;
            }
            // Pendente vencido não bloqueia e não é alterado (expiração é da #37).
            const pending = await tx.subscriptionOrder.findFirst({
              where: {
                userId: data.userId,
                status: SubscriptionOrderStatus.PENDING,
                expiresAt: { gt: now },
              },
              orderBy: { createdAt: 'desc' },
            });
            if (pending) {
              return { outcome: 'EXISTING', order: pending } as const;
            }
            const order = await tx.subscriptionOrder.create({ data });
            return { outcome: 'CREATED', order } as const;
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (error) {
        const conflict =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === SERIALIZATION_CONFLICT;
        if (!conflict || attempt >= MAX_ATTEMPTS) throw error;
      }
    }
  }
}
