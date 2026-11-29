import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  GatewayUnavailableError,
  PaymentGateway,
  type CardPaymentInput,
  type CardPaymentResult,
} from './payment-gateway.js';

const PAYMENTS_URL = 'https://api.mercadopago.com/v1/payments';
const TIMEOUT_MS = 10_000;

interface MercadoPagoPaymentResponse {
  id: number | string;
  status: string;
  status_detail?: string;
}

@Injectable()
export class MercadoPagoGateway extends PaymentGateway {
  constructor(private readonly config: ConfigService) {
    super();
  }

  async createCardPayment(input: CardPaymentInput): Promise<CardPaymentResult> {
    const accessToken = this.config.getOrThrow<string>('MP_ACCESS_TOKEN');

    let response: Response;
    try {
      response = await fetch(PAYMENTS_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'X-Idempotency-Key': input.idempotencyKey,
        },
        body: JSON.stringify({
          transaction_amount: input.amountCents / 100,
          token: input.token,
          description: input.description,
          installments: 1,
          payment_method_id: input.paymentMethodId,
          ...(input.issuerId ? { issuer_id: input.issuerId } : {}),
          payer: input.payer,
          external_reference: input.orderId,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      // Descarta o erro original: o texto dele poderia carregar o token (RN20).
      throw new GatewayUnavailableError();
    }

    // Cartão recusado volta 2xx com status "rejected"; só o resto é indisponibilidade.
    if (!response.ok) {
      throw new GatewayUnavailableError(
        `Gateway de pagamento respondeu ${response.status}`,
      );
    }

    let body: MercadoPagoPaymentResponse;
    try {
      body = (await response.json()) as MercadoPagoPaymentResponse;
    } catch {
      throw new GatewayUnavailableError();
    }

    return {
      gatewayPaymentId: String(body.id),
      status: body.status,
      statusDetail: body.status_detail,
    };
  }
}
