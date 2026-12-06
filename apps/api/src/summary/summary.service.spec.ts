import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { Clock } from '../common/clock.js';
import type { SubscriptionsService } from '../subscriptions/subscriptions.service.js';
import type { SummaryRepository } from './summary.repository.js';
import { SummaryService } from './summary.service.js';

describe('SummaryService.get: limite do plano gratuito', () => {
  // 15/12/2026 12:00 em Brasília: o mês corrente é dezembro de 2026.
  const agora = new Date('2026-12-15T15:00:00.000Z');

  function criar(premium: boolean) {
    const repository = {
      findConfirmedInRange: vi.fn().mockResolvedValue([]),
    };
    const subscriptionsService = {
      isPremium: vi.fn().mockResolvedValue(premium),
    };
    const service = new SummaryService(
      repository as unknown as SummaryRepository,
      { now: () => agora } as unknown as Clock,
      subscriptionsService as unknown as SubscriptionsService,
    );
    return { service, repository, subscriptionsService };
  }

  it('gratuito pedindo mês anterior: 403 com convite e nenhuma compra lida (CA5)', async () => {
    const { service, repository, subscriptionsService } = criar(false);

    const resultado = service.get('u1', '2026-11');

    await expect(resultado).rejects.toBeInstanceOf(ForbiddenException);
    await expect(resultado).rejects.toMatchObject({
      response: { message: expect.stringContaining('premium') },
    });
    expect(subscriptionsService.isPremium).toHaveBeenCalledWith('u1');
    expect(repository.findConfirmedInRange).not.toHaveBeenCalled();
  });

  it('premium pedindo mês anterior: lê o mês pedido no mesmo formato (CA6)', async () => {
    const { service, repository } = criar(true);

    const res = await service.get('u1', '2026-11');

    expect(repository.findConfirmedInRange).toHaveBeenCalledWith(
      'u1',
      new Date('2026-11-01T00:00:00.000Z'),
      new Date('2026-12-01T00:00:00.000Z'),
    );
    expect(res).toEqual({
      month: '2026-11',
      totalCents: 0,
      cashDiscountCents: 0,
      categories: [],
      stores: [],
    });
  });

  it.each([undefined, '2026-12'])(
    'mês corrente (%j): não consulta premium e lê as compras',
    async (month) => {
      const { service, repository, subscriptionsService } = criar(false);

      const res = await service.get('u1', month);

      expect(res.month).toBe('2026-12');
      expect(subscriptionsService.isPremium).not.toHaveBeenCalled();
      expect(repository.findConfirmedInRange).toHaveBeenCalledTimes(1);
    },
  );

  it('mês futuro segue 400 para qualquer perfil, sem consultar premium nem ler compras', async () => {
    for (const premium of [false, true]) {
      const { service, repository, subscriptionsService } = criar(premium);

      await expect(service.get('u1', '2027-01')).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(subscriptionsService.isPremium).not.toHaveBeenCalled();
      expect(repository.findConfirmedInRange).not.toHaveBeenCalled();
    }
  });
});
