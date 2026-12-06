import { orderLines } from './summary-order.js';

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const line = (name: string | null, lastDate: string, subtotalCents = 1) => ({
  name,
  subtotalCents,
  lastDate: day(lastDate),
});

describe('orderLines', () => {
  it('ordena pela data mais recente, da mais nova para a mais antiga', () => {
    const result = orderLines([
      line('Antiga', '2026-12-01'),
      line('Nova', '2026-12-20'),
      line('Meio', '2026-12-10'),
    ]);

    expect(result.map((l) => l.name)).toEqual(['Nova', 'Meio', 'Antiga']);
  });

  it('empata a data pelo nome, sem diferenciar acento nem maiúsculas', () => {
    const result = orderLines([
      line('Zebra', '2026-12-05'),
      line('álcool', '2026-12-05'),
      line('Bebidas', '2026-12-05'),
    ]);

    expect(result.map((l) => l.name)).toEqual(['álcool', 'Bebidas', 'Zebra']);
  });

  it('no empate de data, o nome nulo vem depois dos nomes', () => {
    const result = orderLines([
      line(null, '2026-12-05'),
      line('Zebra', '2026-12-05'),
    ]);

    expect(result.map((l) => l.name)).toEqual(['Zebra', null]);
  });

  it('a loja ausente entra pela data da sua compra mais recente', () => {
    const result = orderLines([
      line('Mercado', '2026-12-05'),
      line(null, '2026-12-09'),
    ]);

    expect(result.map((l) => l.name)).toEqual([null, 'Mercado']);
  });

  it('devolve só nome e subtotal, sem a data', () => {
    const result = orderLines([line('A', '2026-12-05', 700)]);

    expect(result).toEqual([{ name: 'A', subtotalCents: 700 }]);
  });
});
