import { NotFoundException } from '@nestjs/common';
import type { PlansRepository } from './plans.repository.js';
import { PlansService } from './plans.service.js';

describe('PlansService.findActiveById', () => {
  const plano = { id: 'p1', name: 'Premium', priceCents: 1990, active: true };

  function criarService(encontrado: typeof plano | null) {
    const repository = {
      findActiveById: vi.fn().mockResolvedValue(encontrado),
    } as unknown as PlansRepository;
    return { service: new PlansService(repository), repository };
  }

  it('devolve o plano ativo', async () => {
    const { service } = criarService(plano);
    await expect(service.findActiveById('p1')).resolves.toEqual(plano);
  });

  it('lança 404 quando o plano é inexistente ou inativo', async () => {
    const { service } = criarService(null);
    await expect(service.findActiveById('p1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
