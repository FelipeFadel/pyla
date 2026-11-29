// Regras puras de estado (sem Nest, sem Prisma Client): decidem se uma mudança
// de status é permitida. É isso que impede o aviso atrasado de regredir o
// pedido (RN18).
import { SubscriptionOrderStatus } from '../generated/prisma/enums.js';

// Nível de cada status do gateway. Só avança de nível, nunca volta.
const PAYMENT_LEVEL: Record<string, number> = {
  pending: 0,
  in_process: 0,
  approved: 1,
  rejected: 1,
  cancelled: 1,
  refunded: 2,
  charged_back: 2,
};

// Pagamento: só passa para um nível maior. Mesmo nível (approved → rejected),
// status repetido e status desconhecido não são transição.
export function canAdvancePayment(from: string, to: string): boolean {
  const fromLevel = PAYMENT_LEVEL[from];
  const toLevel = PAYMENT_LEVEL[to];
  if (fromLevel === undefined || toLevel === undefined) return false;
  return toLevel > fromLevel;
}

// Pedido: só PENDING → PAID e PENDING → REFUSED. PAID, REFUSED e EXPIRED são
// finais.
export function canTransitionOrder(
  from: SubscriptionOrderStatus,
  to: SubscriptionOrderStatus,
): boolean {
  if (from !== SubscriptionOrderStatus.PENDING) return false;
  return (
    to === SubscriptionOrderStatus.PAID ||
    to === SubscriptionOrderStatus.REFUSED
  );
}
