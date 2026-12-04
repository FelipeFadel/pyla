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

// Pagamento consultado no gateway. Valor em centavos, como no resto do sistema.
export interface GatewayPayment {
  gatewayPaymentId: string;
  status: string;
  statusDetail?: string;
  amountCents: number;
  externalReference?: string;
  // Quando o gateway aprovou; ausente se ele não informar uma data válida.
  approvedAt?: Date;
}

// Erro de domínio: o gateway não conhece o pagamento consultado (404).
export class PaymentNotFoundError extends Error {
  constructor(message = 'Pagamento não encontrado no gateway') {
    super(message);
    this.name = 'PaymentNotFoundError';
  }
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

  // Consulta o pagamento no gateway. Lança PaymentNotFoundError se ele não
  // existe e GatewayUnavailableError se o gateway está fora ou lento.
  abstract getPayment(gatewayPaymentId: string): Promise<GatewayPayment>;
}
