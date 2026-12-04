import { SubscriptionOrderStatus } from '../generated/prisma/enums.js';
import {
  canAdvancePayment,
  canTransitionOrder,
} from './payment-state.js';

describe('canAdvancePayment', () => {
  it('aceita in_process → approved', () => {
    expect(canAdvancePayment('in_process', 'approved')).toBe(true);
  });

  it('recusa pending → in_process (mesmo nível) e aceita pending → rejected', () => {
    expect(canAdvancePayment('pending', 'in_process')).toBe(false);
    expect(canAdvancePayment('pending', 'rejected')).toBe(true);
  });

  it('aceita approved → refunded e approved → charged_back', () => {
    expect(canAdvancePayment('approved', 'refunded')).toBe(true);
    expect(canAdvancePayment('approved', 'charged_back')).toBe(true);
  });

  it('aceita in_process → cancelled', () => {
    expect(canAdvancePayment('in_process', 'cancelled')).toBe(true);
  });

  it('recusa approved → in_process (não regride)', () => {
    expect(canAdvancePayment('approved', 'in_process')).toBe(false);
  });

  it('recusa refunded → approved', () => {
    expect(canAdvancePayment('refunded', 'approved')).toBe(false);
  });

  it('recusa mudança dentro do mesmo nível: approved → rejected', () => {
    expect(canAdvancePayment('approved', 'rejected')).toBe(false);
    expect(canAdvancePayment('refunded', 'charged_back')).toBe(false);
  });

  it('mesmo status repetido não é transição', () => {
    expect(canAdvancePayment('approved', 'approved')).toBe(false);
    expect(canAdvancePayment('in_process', 'in_process')).toBe(false);
  });

  it('recusa status desconhecido do gateway', () => {
    expect(canAdvancePayment('approved', 'banana')).toBe(false);
    expect(canAdvancePayment('banana', 'approved')).toBe(false);
  });
});

describe('canTransitionOrder', () => {
  const { PENDING, PAID, REFUSED, EXPIRED } = SubscriptionOrderStatus;

  it('permite PENDING → PAID', () => {
    expect(canTransitionOrder(PENDING, PAID)).toBe(true);
  });

  it('permite PENDING → REFUSED', () => {
    expect(canTransitionOrder(PENDING, REFUSED)).toBe(true);
  });

  it('recusa PENDING → EXPIRED (é do job da #37)', () => {
    expect(canTransitionOrder(PENDING, EXPIRED)).toBe(false);
  });

  it('recusa qualquer saída de PAID, REFUSED e EXPIRED', () => {
    for (const final of [PAID, REFUSED, EXPIRED]) {
      for (const to of [PENDING, PAID, REFUSED, EXPIRED]) {
        expect(canTransitionOrder(final, to)).toBe(false);
      }
    }
  });

  it('recusa PENDING → PENDING', () => {
    expect(canTransitionOrder(PENDING, PENDING)).toBe(false);
  });
});
