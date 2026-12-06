import { sumItemsCents } from '../src/common/purchase-calculations.js';
import {
  buildPurchasePlan,
  PRODUCTS,
  STORE_NAMES,
} from './seed-data.js';

const TODAY = '2026-12-06';

describe('buildPurchasePlan', () => {
  const plan = buildPurchasePlan(TODAY);
  const confirmed = plan.filter((p) => p.status === 'CONFIRMED');

  it('espalha as compras confirmadas pelo mês corrente e os dois anteriores', () => {
    const months = new Set(confirmed.map((p) => p.date.slice(0, 7)));
    expect([...months].sort()).toEqual(['2026-10', '2026-11', '2026-12']);
  });

  it('não lança compra depois de hoje', () => {
    expect(plan.every((p) => p.date <= TODAY)).toBe(true);
  });

  it('tem compra no dia 1º e no dia 31 quando o mês tem 31 dias', () => {
    const dates = confirmed.map((p) => p.date);
    expect(dates).toContain('2026-10-01');
    expect(dates).toContain('2026-10-31');
  });

  it('tem compras com dias diferentes dentro do mesmo mês', () => {
    const novembro = confirmed.filter((p) => p.date.startsWith('2026-11'));
    expect(new Set(novembro.map((p) => p.date)).size).toBeGreaterThan(1);
  });

  it('tem compras com e sem loja', () => {
    expect(confirmed.some((p) => p.storeName === null)).toBe(true);
    expect(confirmed.some((p) => p.storeName !== null)).toBe(true);
  });

  it('só usa lojas que o seed cadastra', () => {
    for (const p of plan) {
      if (p.storeName !== null) expect(STORE_NAMES).toContain(p.storeName);
    }
  });

  it('tem desconto por item', () => {
    expect(
      confirmed.some((p) => p.items.some((i) => i.discountCents > 0)),
    ).toBe(true);
  });

  it('tem desconto de caixa, e o total pago é a soma dos itens menos esse desconto', () => {
    const comDescontoDeCaixa = confirmed.filter((p) => p.cashDiscountCents > 0);
    expect(comDescontoDeCaixa.length).toBeGreaterThan(0);
    for (const p of confirmed) {
      const soma = sumItemsCents(p.items);
      expect(p.paidTotalCents).toBe(soma - p.cashDiscountCents);
    }
  });

  it('inclui exatamente uma compra DRAFT, com itens', () => {
    const drafts = plan.filter((p) => p.status === 'DRAFT');
    expect(drafts).toHaveLength(1);
    expect(drafts[0]!.items.length).toBeGreaterThan(0);
  });

  it.each([1, 2, 3, 4])(
    'inclui exatamente uma compra DRAFT quando hoje é dia %i do mês',
    (dia) => {
      const hoje = `2026-12-${String(dia).padStart(2, '0')}`;
      const drafts = buildPurchasePlan(hoje).filter((p) => p.status === 'DRAFT');
      expect(drafts).toHaveLength(1);
      expect(drafts[0]!.items.length).toBeGreaterThan(0);
    },
  );

  it('usa unidade e tamanho de embalagem coerentes com o produto', () => {
    const arroz = PRODUCTS.find((p) => p.name === 'Arroz');
    const leite = PRODUCTS.find((p) => p.name === 'Leite');
    const pilha = PRODUCTS.find((p) => p.name === 'Pilha');
    expect(arroz).toMatchObject({ unit: 'KG', packageSize: '5' });
    expect(leite).toMatchObject({ unit: 'L', packageSize: '1' });
    expect(pilha).toMatchObject({ unit: 'UNIT', packageSize: '4' });
  });

  it('todo item usa um produto cadastrado', () => {
    const nomes = PRODUCTS.map((p) => p.name);
    for (const p of plan) {
      for (const i of p.items) expect(nomes).toContain(i.productName);
    }
  });
});
