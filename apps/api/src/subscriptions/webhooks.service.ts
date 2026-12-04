import {
  BadGatewayException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import {
  GatewayUnavailableError,
  PaymentGateway,
  PaymentNotFoundError,
} from './gateway/payment-gateway.js';
import { addCalendarMonth } from './period.js';
import {
  PaymentOutcome,
  SubscriptionsRepository,
} from './subscriptions.repository.js';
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
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    private readonly repository: SubscriptionsRepository,
    private readonly clock: Clock,
    private readonly config: ConfigService,
    private readonly gateway: PaymentGateway,
  ) {}

  // A assinatura é conferida antes de qualquer leitura de estado ou consulta
  // ao gateway. O evento é gravado em todos os casos (RN18).
  // TODO #40: sem reconciliação ativa. Se o webhook não chegar, o pedido fica
  // PENDING e a pessoa segue gratuita, mesmo tendo pago.
  async handle(req: WebhookRequest): Promise<void> {
    const dataId = text(req.query['data.id']);
    const type = text(req.query.type) ?? 'unknown';
    const payload = req.body ?? {};

    const valid = verifyWebhookSignature({
      signatureHeader: req.signature,
      requestId: req.requestId,
      dataId,
      secret: this.config.getOrThrow<string>('PAGAMENTO_WEBHOOK_SECRET'),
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

    const outcome: PaymentOutcome | 'GATEWAY_ERROR' =
      type === 'payment' && dataId
        ? await this.processPayment(dataId)
        : 'IGNORED';
    await this.repository.recordWebhookEvent({
      ...base,
      signatureValid: true,
      outcome,
    });
    // Gateway fora: o evento fica gravado e o 5xx faz o gateway reenviar o aviso.
    if (outcome === 'GATEWAY_ERROR') {
      throw new BadGatewayException({
        message:
          'Não foi possível consultar o gateway de pagamento. Tente novamente em instantes.',
      });
    }
  }

  // Status, valor e pedido vêm da consulta ao gateway, nunca do corpo do aviso.
  // O external_reference é o id do pedido. Status fora dos tratados ficam
  // registrados como IGNORED.
  private async processPayment(
    gatewayPaymentId: string,
  ): Promise<PaymentOutcome | 'GATEWAY_ERROR'> {
    let payment;
    try {
      payment = await this.gateway.getPayment(gatewayPaymentId);
    } catch (error) {
      if (error instanceof PaymentNotFoundError) return 'UNKNOWN_ORDER';
      if (error instanceof GatewayUnavailableError) {
        this.logger.warn(
          `Gateway indisponível na consulta do pagamento ${gatewayPaymentId}: ${error.message}`,
        );
        return 'GATEWAY_ERROR';
      }
      throw error;
    }
    if (!payment.externalReference) return 'UNKNOWN_ORDER';
    const data = {
      orderId: payment.externalReference,
      gatewayPaymentId: payment.gatewayPaymentId,
      status: payment.status,
      statusDetail: payment.statusDetail,
      amountCents: payment.amountCents,
    };

    switch (payment.status) {
      case 'approved':
        // TODO #37: pagamento aprovado depois das 24h ativa mesmo assim; o
        // pedido vencido não vira EXPIRED no banco.
        // TODO #38: um pagamento vale um período (1 mês), sem renovação
        // automática.
        // TODO #41: aprovado em pedido REFUSED ou EXPIRED não ativa nada, só
        // fica registrado; o estorno do valor cobrado é feito à mão.
        return this.repository.applyApprovedPayment({
          ...data,
          // O mês conta da aprovação; sem a data, do processamento do aviso.
          periodEnd: addCalendarMonth(payment.approvedAt ?? this.clock.now(), 1),
        });
      case 'rejected':
      case 'cancelled':
        return this.repository.applyRefusedPayment(data);
      case 'in_process':
      case 'pending':
        return this.repository.applyPendingPayment(data);
      case 'refunded':
      case 'charged_back':
        return this.repository.applyReversedPayment(data);
      default:
        return 'IGNORED';
    }
  }
}
