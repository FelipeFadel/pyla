import { ConflictException } from '@nestjs/common';
import { SubscriptionOrderStatus } from '../generated/prisma/enums.js';
import type { ConfigService } from '@nestjs/config';
import type { Clock } from '../common/clock.js';
import type { PlansService } from '../plans/plans.service.js';
import type { PayOrderDto } from './dto/pay-order.dto.js';
import type { UsersService } from '../users/users.service.js';
import type { PaymentGateway } from './gateway/payment-gateway.js';
import type { SubscriptionsRepository } from './subscriptions.repository.js';
import { SubscriptionsService } from './subscriptions.service.js';

describe('SubscriptionsService.payOrder', () => {
  const agora = new Date('2026-01-01T12:00:00Z');
  const pedido = {
    id: 'o1',
    status: SubscriptionOrderStatus.PENDING,
    priceCents: 1990,
    expiresAt: new Date('2026-01-02T12:00:00Z'),
  };
  const dto = {
    token: 'tok',
    paymentMethodId: 'visa',
    payer: { identification: { type: 'CPF', number: '1' } },
  } as unknown as PayOrderDto;

  function criar() {
    const repository = {
      findOrderByIdAndUser: vi.fn().mockResolvedValue(pedido),
      hasBlockingPayment: vi.fn().mockResolvedValue(false),
      acquirePayLock: vi.fn().mockResolvedValue(true),
      releasePayLock: vi.fn().mockResolvedValue(undefined),
      countPaymentsByOrder: vi.fn().mockResolvedValue(0),
      recordPayment: vi.fn().mockResolvedValue('PENDING'),
    };
    const gateway = {
      createCardPayment: vi
        .fn()
        .mockResolvedValue({ gatewayPaymentId: 'g1', status: 'approved' }),
    };
    const service = new SubscriptionsService(
      repository as unknown as SubscriptionsRepository,
      {} as PlansService,
      { now: () => agora } as unknown as Clock,
      gateway as unknown as PaymentGateway,
      {
        findById: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com' }),
      } as unknown as UsersService,
      {} as ConfigService,
    );
    return { service, repository, gateway };
  }

  it('repete a checagem de pagamento após a trava: 409, libera a trava e não chama o gateway', async () => {
    const { service, repository, gateway } = criar();
    repository.hasBlockingPayment
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    await expect(service.payOrder('u1', 'o1', dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(gateway.createCardPayment).not.toHaveBeenCalled();
    expect(repository.releasePayLock).toHaveBeenCalledWith('o1');
  });

  it('propaga o erro original quando a liberação da trava também falha', async () => {
    const { service, repository, gateway } = criar();
    const erroA = new Error('A: gateway caiu');
    gateway.createCardPayment.mockRejectedValue(erroA);
    repository.releasePayLock.mockRejectedValue(new Error('B: banco fora'));

    await expect(service.payOrder('u1', 'o1', dto)).rejects.toBe(erroA);
  });
});

describe('SubscriptionsService.isPremium', () => {
  const agora = new Date('2026-01-01T12:00:00Z');
  const futuro = new Date('2026-02-01T12:00:00Z');
  const passado = new Date('2025-12-31T12:00:00Z');

  function criar(assinatura: unknown) {
    const repository = {
      findSubscriptionByUser: vi.fn().mockResolvedValue(assinatura),
    };
    const service = new SubscriptionsService(
      repository as unknown as SubscriptionsRepository,
      {} as PlansService,
      { now: () => agora } as unknown as Clock,
      {} as PaymentGateway,
      {} as UsersService,
      {} as ConfigService,
    );
    return { service, repository };
  }

  it.each([
    ['ACTIVE vigente', { status: 'ACTIVE', currentPeriodEnd: futuro }, true],
    ['CANCELED vigente', { status: 'CANCELED', currentPeriodEnd: futuro }, true],
    ['ACTIVE vencida', { status: 'ACTIVE', currentPeriodEnd: passado }, false],
    ['sem assinatura', null, false],
  ])('%s', async (_nome, assinatura, esperado) => {
    const { service, repository } = criar(assinatura);

    expect(await service.isPremium('u1')).toBe(esperado);
    expect(repository.findSubscriptionByUser).toHaveBeenCalledWith('u1');
  });
});
