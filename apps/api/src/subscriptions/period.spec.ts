import { addCalendarMonth } from './period.js';

describe('addCalendarMonth', () => {
  it('trava no último dia de fevereiro: 31/01 vira 28/02', () => {
    const result = addCalendarMonth(new Date('2026-01-31T12:00:00.000Z'), 1);
    expect(result.toISOString()).toBe('2026-02-28T12:00:00.000Z');
  });

  it('em ano bissexto, 31/01 vira 29/02', () => {
    const result = addCalendarMonth(new Date('2028-01-31T12:00:00.000Z'), 1);
    expect(result.toISOString()).toBe('2028-02-29T12:00:00.000Z');
  });

  it('30/03 vira 30/04 (abril tem 30 dias)', () => {
    const result = addCalendarMonth(new Date('2026-03-30T12:00:00.000Z'), 1);
    expect(result.toISOString()).toBe('2026-04-30T12:00:00.000Z');
  });

  it('31/03 vira 30/04', () => {
    const result = addCalendarMonth(new Date('2026-03-31T12:00:00.000Z'), 1);
    expect(result.toISOString()).toBe('2026-04-30T12:00:00.000Z');
  });

  it('mantém o dia quando o mês seguinte comporta', () => {
    const result = addCalendarMonth(new Date('2026-11-29T08:30:15.123Z'), 1);
    expect(result.toISOString()).toBe('2026-12-29T08:30:15.123Z');
  });

  it('vira o ano: 15/12 vira 15/01 do ano seguinte', () => {
    const result = addCalendarMonth(new Date('2026-12-15T00:00:00.000Z'), 1);
    expect(result.toISOString()).toBe('2027-01-15T00:00:00.000Z');
  });

  it('não altera a data recebida', () => {
    const input = new Date('2026-01-31T12:00:00.000Z');
    addCalendarMonth(input, 1);
    expect(input.toISOString()).toBe('2026-01-31T12:00:00.000Z');
  });

  it('usa UTC: não depende do fuso da máquina', () => {
    const result = addCalendarMonth(new Date('2026-01-31T23:30:00.000Z'), 1);
    expect(result.toISOString()).toBe('2026-02-28T23:30:00.000Z');
  });
});
