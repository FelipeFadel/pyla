// Regra pura de premium (sem Nest, sem Prisma Client): é a mesma que o
// PremiumGuard vai usar. Premium é derivado, nunca armazenado (architecture.md §5.1).
import { SubscriptionStatus } from '../generated/prisma/enums.js';

export interface PremiumSubscription {
  status: SubscriptionStatus;
  currentPeriodEnd: Date | null;
}

// Premium: status ACTIVE ou CANCELED e now < currentPeriodEnd. Sem assinatura
// ou sem período, não é premium.
export function isPremium(
  subscription: PremiumSubscription | null,
  now: Date,
): boolean {
  if (!subscription?.currentPeriodEnd) return false;
  const statusGrantsPremium =
    subscription.status === SubscriptionStatus.ACTIVE ||
    subscription.status === SubscriptionStatus.CANCELED;
  return statusGrantsPremium && now < subscription.currentPeriodEnd;
}
