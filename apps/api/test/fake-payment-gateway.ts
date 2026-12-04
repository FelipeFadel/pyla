import {
  PaymentNotFoundError,
  type CardPaymentInput,
  type CardPaymentResult,
  type GatewayPayment,
} from '../src/subscriptions/gateway/payment-gateway.js';

// Gateway falso dos e2e: nenhuma chamada real ao Mercado Pago.
// Uso: .overrideProvider(PaymentGateway).useValue(fake) e, em cada teste,
// fake.reset() mais fake.payments.set('<id>', {...}) ou fake.getPaymentError = err.
export class FakePaymentGateway {
  createCardPaymentCalls = 0;
  getPaymentCalls: string[] = [];
  // Resposta programada de createCardPayment; os e2e atuais usam vi.fn próprio.
  cardPaymentResult?: CardPaymentResult;
  // id do pagamento -> resposta de getPayment.
  payments = new Map<string, GatewayPayment>();
  // Se definido, getPayment lança este erro (ex.: new GatewayUnavailableError()).
  getPaymentError?: Error;

  reset(): void {
    this.createCardPaymentCalls = 0;
    this.getPaymentCalls = [];
    this.cardPaymentResult = undefined;
    this.payments.clear();
    this.getPaymentError = undefined;
  }

  async createCardPayment(_input: CardPaymentInput): Promise<CardPaymentResult> {
    this.createCardPaymentCalls += 1;
    if (!this.cardPaymentResult) {
      throw new Error('FakePaymentGateway: cardPaymentResult não programado');
    }
    return this.cardPaymentResult;
  }

  async getPayment(gatewayPaymentId: string): Promise<GatewayPayment> {
    this.getPaymentCalls.push(gatewayPaymentId);
    if (this.getPaymentError) throw this.getPaymentError;
    const payment = this.payments.get(gatewayPaymentId);
    if (!payment) throw new PaymentNotFoundError();
    return payment;
  }
}
