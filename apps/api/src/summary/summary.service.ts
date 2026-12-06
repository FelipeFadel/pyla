import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { SubscriptionsService } from '../subscriptions/subscriptions.service.js';
import { Clock, dateInSaoPaulo } from '../common/clock.js';
import {
  cashDiscountCents,
  itemValueCents,
  purchaseTotalCents,
  sumItemsCents,
} from '../common/purchase-calculations.js';
import { orderLines } from './summary-order.js';
import { SummaryRepository } from './summary.repository.js';

export interface SummaryLine {
  name: string | null;
  subtotalCents: number;
}

interface Accumulated {
  subtotalCents: number;
  lastDate: Date;
}

const addTo = (
  lines: Map<string | null, Accumulated>,
  name: string | null,
  cents: number,
  date: Date,
) => {
  const current = lines.get(name);
  lines.set(name, {
    subtotalCents: (current?.subtotalCents ?? 0) + cents,
    lastDate:
      current && current.lastDate.getTime() > date.getTime()
        ? current.lastDate
        : date,
  });
};

const toLines = (lines: Map<string | null, Accumulated>): SummaryLine[] =>
  orderLines([...lines].map(([name, line]) => ({ name, ...line })));

@Injectable()
export class SummaryService {
  constructor(
    private readonly repository: SummaryRepository,
    private readonly clock: Clock,
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  async get(userId: string, requestedMonth?: string) {
    // Mês corrente no calendário de Brasília (YYYY-MM); só ele decide o que é futuro.
    const currentMonth = dateInSaoPaulo(this.clock.now()).slice(0, 7);
    const month = requestedMonth ?? currentMonth;
    // AAAA-MM de mesmo tamanho compara certo como texto.
    if (month > currentMonth) {
      throw new BadRequestException({
        message: 'Não há resumo de mês futuro.',
        details: [
          {
            field: 'month',
            messages: ['Informe o mês corrente ou um anterior.'],
          },
        ],
      });
    }
    // Mês anterior é do premium (CA5): barra antes de ler qualquer compra.
    if (
      month < currentMonth &&
      !(await this.subscriptionsService.isPremium(userId))
    ) {
      throw new ForbiddenException({
        message:
          'O resumo de meses anteriores é do plano premium. Assine para ver o histórico.',
        details: [
          {
            field: 'month',
            messages: ['Meses anteriores ao corrente exigem o plano premium.'],
          },
        ],
      });
    }
    const [year, monthNumber] = month.split('-').map(Number);
    const from = new Date(Date.UTC(year, monthNumber - 1, 1));
    const before = new Date(Date.UTC(year, monthNumber, 1));

    const purchases = await this.repository.findConfirmedInRange(
      userId,
      from,
      before,
    );

    const categories = new Map<string | null, Accumulated>();
    const stores = new Map<string | null, Accumulated>();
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
      addTo(
        stores,
        purchase.store?.name ?? null,
        itemsTotalCents,
        purchase.date,
      );
      purchase.items.forEach((item, index) => {
        addTo(
          categories,
          item.product.category.name,
          itemValueCents(priced[index]),
          purchase.date,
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
