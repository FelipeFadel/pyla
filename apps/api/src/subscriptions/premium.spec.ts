import { SubscriptionStatus } from '../generated/prisma/enums.js';
import { isPremium } from './premium.js';

describe('isPremium', () => {
  const now = new Date('2026-11-29T12:00:00.000Z');
  const future = new Date('2026-12-29T12:00:00.000Z');
  const past = new Date('2026-11-28T12:00:00.000Z');

  it('é verdadeiro com ACTIVE e período no futuro', () => {
    expect(
      isPremium(
        { status: SubscriptionStatus.ACTIVE, currentPeriodEnd: future },
        now,
      ),
    ).toBe(true);
  });

  it('é verdadeiro com CANCELED e período no futuro', () => {
    expect(
      isPremium(
        { status: SubscriptionStatus.CANCELED, currentPeriodEnd: future },
        now,
      ),
    ).toBe(true);
  });

  it('é falso com período vencido', () => {
    expect(
      isPremium(
        { status: SubscriptionStatus.ACTIVE, currentPeriodEnd: past },
        now,
      ),
    ).toBe(false);
  });

  it('é falso no instante exato do fim do período', () => {
    expect(
      isPremium(
        { status: SubscriptionStatus.ACTIVE, currentPeriodEnd: now },
        now,
      ),
    ).toBe(false);
  });

  it('é falso com período nulo', () => {
    expect(
      isPremium(
        { status: SubscriptionStatus.ACTIVE, currentPeriodEnd: null },
        now,
      ),
    ).toBe(false);
  });

  it('é falso com EXPIRED, mesmo com período no futuro', () => {
    expect(
      isPremium(
        { status: SubscriptionStatus.EXPIRED, currentPeriodEnd: future },
        now,
      ),
    ).toBe(false);
  });

  it('é falso sem assinatura', () => {
    expect(isPremium(null, now)).toBe(false);
  });
});
