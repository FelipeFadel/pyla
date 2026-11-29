import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import { PaymentGateway } from './gateway/payment-gateway.js';
import { addCalendarMonth } from './period.js';
import { SubscriptionsRepository } from './subscriptions.repository.js';
import { verifyWebhookSignature } from './webhook-signature.js';

export interface WebhookRequest {
  query: Record<string, unknown>;
  body: unknown;
  signature: string | undefined;
  requestId: string | undefined;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

@Injectable()
export class WebhooksService {
  constructor(
    private readonly repository: SubscriptionsRepository,
    private readonly clock: Clock,
    private readonly config: ConfigService,
    private readonly gateway: PaymentGateway,
  ) {}

  // A assinatura é conferida antes de qualquer leitura de estado ou consulta
  // ao gateway. O evento é gravado em todos os casos (RN18).
  async handle(req: WebhookRequest): Promise<void> {
    const dataId = text(req.query['data.id']);
    const type = text(req.query.type) ?? 'unknown';
    const payload = req.body ?? {};

    const valid = verifyWebhookSignature({
      signatureHeader: req.signature,
      requestId: req.requestId,
      dataId,
      secret: this.config.getOrThrow<string>('MP_WEBHOOK_SECRET'),
      now: this.clock.now(),
    });
    const base = { type, gatewayPaymentId: dataId, payload };

    if (!valid) {
      await this.repository.recordWebhookEvent({
        ...base,
        signatureValid: false,
        outcome: 'SIGNATURE_INVALID',
      });
      throw new UnauthorizedException({ message: 'Assinatura inválida.' });
    }

    const outcome =
      type === 'payment' && dataId
        ? await this.processPayment(dataId)
        : 'IGNORED';
    await this.repository.recordWebhookEvent({
      ...base,
      signatureValid: true,
      outcome,
    });
  }

  // Status, valor e pedido vêm da consulta ao gateway, nunca do corpo do aviso.
  // O external_reference é o id do pedido. Só o aprovado tem efeito aqui; os
  // demais casos ficam registrados como IGNORED.
  private async processPayment(
    gatewayPaymentId: string,
  ): Promise<'ACTIVATED' | 'IGNORED'> {
    const payment = await this.gateway.getPayment(gatewayPaymentId);
    if (payment.status !== 'approved' || !payment.externalReference) {
      return 'IGNORED';
    }
    // TODO #37: pagamento aprovado depois das 24h ativa mesmo assim; o pedido
    // vencido não vira EXPIRED no banco.
    // TODO #38: um pagamento vale um período (1 mês), sem renovação automática.
    return this.repository.applyApprovedPayment({
      orderId: payment.externalReference,
      gatewayPaymentId: payment.gatewayPaymentId,
      status: payment.status,
      statusDetail: payment.statusDetail,
      amountCents: payment.amountCents,
      periodEnd: addCalendarMonth(this.clock.now(), 1),
    });
  }
}
