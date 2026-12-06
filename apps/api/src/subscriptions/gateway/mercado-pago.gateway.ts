import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  GatewayUnavailableError,
  PaymentGateway,
  PaymentNotFoundError,
  type CardPaymentInput,
  type CardPaymentResult,
  type GatewayPayment,
} from './payment-gateway.js';

const PAYMENTS_URL = 'https://api.mercadopago.com/v1/payments';
const TIMEOUT_MS = 10_000;
const MAX_ERROR_TEXT = 300;

interface MercadoPagoErrorResponse {
  message?: unknown;
  cause?: { code?: number | string; description?: string }[];
}

interface MercadoPagoPaymentResponse {
  id: number | string;
  status: string;
  status_detail?: string;
  transaction_amount?: number;
  external_reference?: string | null;
  date_approved?: string | null;
}

// ISO 8601 com fuso. Ausente, null ou ilegível vira undefined.
function parseDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

@Injectable()
export class MercadoPagoGateway extends PaymentGateway {
  constructor(private readonly config: ConfigService) {
    super();
  }

  async createCardPayment(input: CardPaymentInput): Promise<CardPaymentResult> {
    const accessToken = this.config.getOrThrow<string>('PAGAMENTO_ACCESS_TOKEN');

    const response = await this.send(PAYMENTS_URL, {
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
    });

    // Cartão recusado volta 2xx com status "rejected"; só o resto é indisponibilidade.
    if (!response.ok) {
      throw await this.unavailable(response, accessToken);
    }

    const body = await this.readBody(response);
    return {
      gatewayPaymentId: String(body.id),
      status: body.status,
      statusDetail: body.status_detail,
    };
  }

  async getPayment(gatewayPaymentId: string): Promise<GatewayPayment> {
    const accessToken = this.config.getOrThrow<string>('PAGAMENTO_ACCESS_TOKEN');

    const response = await this.send(
      `${PAYMENTS_URL}/${encodeURIComponent(gatewayPaymentId)}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    if (response.status === 404) {
      throw new PaymentNotFoundError();
    }
    if (!response.ok) {
      throw await this.unavailable(response, accessToken);
    }

    const body = await this.readBody(response);
    if (typeof body.transaction_amount !== 'number') {
      throw new GatewayUnavailableError();
    }
    return {
      gatewayPaymentId: String(body.id),
      status: body.status,
      statusDetail: body.status_detail,
      // Math.round evita o erro de ponto flutuante (19.9 * 100 = 1990.0000000000002).
      amountCents: Math.round(body.transaction_amount * 100),
      externalReference: body.external_reference ?? undefined,
      approvedAt: parseDate(body.date_approved),
    };
  }

  // Monta o erro com o status e o motivo que o gateway devolveu (message e
  // cause), para o log mostrar por que falhou. O token nunca entra (RN20) e o
  // texto tem tamanho limitado. Corpo ilegível deixa só o status.
  private async unavailable(
    response: Response,
    accessToken: string,
  ): Promise<GatewayUnavailableError> {
    const base = `Gateway de pagamento respondeu ${response.status}`;
    const detail = await this.readErrorDetail(response);
    const text = detail ? `${base}: ${detail}` : base;
    return new GatewayUnavailableError(
      text.split(accessToken).join('[oculto]').slice(0, MAX_ERROR_TEXT),
    );
  }

  private async readErrorDetail(response: Response): Promise<string> {
    try {
      const body = (await response.json()) as MercadoPagoErrorResponse;
      const parts: string[] = [];
      if (typeof body.message === 'string') parts.push(body.message);
      if (Array.isArray(body.cause)) {
        for (const cause of body.cause) {
          parts.push(`causa ${cause.code ?? '?'} ${cause.description ?? ''}`.trim());
        }
      }
      return parts.join(' | ');
    } catch {
      return '';
    }
  }

  private async send(url: string, init: RequestInit): Promise<Response> {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch {
      // Descarta o erro original: o texto dele poderia carregar o token (RN20).
      throw new GatewayUnavailableError();
    }
  }

  private async readBody(
    response: Response,
  ): Promise<MercadoPagoPaymentResponse> {
    try {
      return (await response.json()) as MercadoPagoPaymentResponse;
    } catch {
      throw new GatewayUnavailableError();
    }
  }
}
