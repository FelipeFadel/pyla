export interface CardPaymentInput {
  amountCents: number;
  token: string;
  paymentMethodId: string;
  issuerId?: string;
  payer: {
    email: string;
    identification: { type: string; number: string };
  };
  orderId: string;
  description: string;
  idempotencyKey: string;
}

export interface CardPaymentResult {
  gatewayPaymentId: string;
  status: string;
  statusDetail?: string;
}

// Erro de domínio: gateway fora do ar, timeout ou resposta inesperada.
// Não depende do HTTP do Nest; o service traduz para 502.
export class GatewayUnavailableError extends Error {
  constructor(message = 'Gateway de pagamento indisponível') {
    super(message);
    this.name = 'GatewayUnavailableError';
  }
}

// Porta do gateway. Classe abstrata para servir de token de injeção do Nest.
export abstract class PaymentGateway {
  abstract createCardPayment(
    input: CardPaymentInput,
  ): Promise<CardPaymentResult>;
}
