import { Injectable } from '@nestjs/common';
import { Clock, dateInSaoPaulo } from '../common/clock.js';
import {
  cashDiscountCents,
  itemValueCents,
  purchaseTotalCents,
  sumItemsCents,
} from '../common/purchase-calculations.js';
import { SummaryRepository } from './summary.repository.js';

export interface SummaryLine {
  name: string | null;
  subtotalCents: number;
}

const addTo = (
  lines: Map<string | null, number>,
  name: string | null,
  cents: number,
) => lines.set(name, (lines.get(name) ?? 0) + cents);

const toLines = (lines: Map<string | null, number>): SummaryLine[] =>
  [...lines].map(([name, subtotalCents]) => ({ name, subtotalCents }));

@Injectable()
export class SummaryService {
  constructor(
    private readonly repository: SummaryRepository,
    private readonly clock: Clock,
  ) {}

  async get(userId: string) {
    // Mês corrente no calendário de Brasília (YYYY-MM).
    const month = dateInSaoPaulo(this.clock.now()).slice(0, 7);
    const [year, monthNumber] = month.split('-').map(Number);
    const from = new Date(Date.UTC(year, monthNumber - 1, 1));
    const before = new Date(Date.UTC(year, monthNumber, 1));

    const purchases = await this.repository.findConfirmedInRange(
      userId,
      from,
      before,
    );

    const categories = new Map<string | null, number>();
    const stores = new Map<string | null, number>();
    let totalCents = 0;
    let discountCents = 0;

    for (const purchase of purchases) {
      const priced = purchase.items.map((item) => ({
        quantity: Number(item.quantity),
        fullPriceCents: item.fullPriceCents,
        discountCents: item.discountCents,
      }));
      const itemsTotalCents = sumItemsCents(priced);
      const paid = purchase.paidTotalCents ?? undefined;
      totalCents += purchaseTotalCents(itemsTotalCents, paid);
      // O desconto de caixa do mês sai negativo e não é rateado entre os itens (RN08).
      discountCents -= cashDiscountCents(itemsTotalCents, paid);
      addTo(stores, purchase.store?.name ?? null, itemsTotalCents);
      purchase.items.forEach((item, index) => {
        addTo(
          categories,
          item.product.category.name,
          itemValueCents(priced[index]),
        );
      });
    }

    return {
      month,
      totalCents,
      cashDiscountCents: discountCents,
      categories: toLines(categories),
      stores: toLines(stores),
    };
  }
}
