// Dados fixos do seed do usuário de teste (user@pyla.com). Puro: sem Prisma,
// para o plano de compras ser testável. Dinheiro em centavos.
import {
  sumItemsCents,
  type DiscountedItem,
} from '../src/common/purchase-calculations.js';

export type UnitName = 'KG' | 'G' | 'L' | 'ML' | 'UNIT';

export interface ProductFixture {
  name: string;
  categoryName: string;
  unit: UnitName;
  packageSize: string;
  // Preço de uma embalagem (packageSize); o item cobra fullPriceCents × quantity.
  fullPriceCents: number;
}

export const PRODUCTS: ProductFixture[] = [
  { name: 'Arroz', categoryName: 'Mercearia', unit: 'KG', packageSize: '5', fullPriceCents: 2490 },
  { name: 'Banana', categoryName: 'Hortifruti', unit: 'KG', packageSize: '1', fullPriceCents: 699 },
  { name: 'Frango', categoryName: 'Carnes e peixes', unit: 'KG', packageSize: '1', fullPriceCents: 1299 },
  { name: 'Leite', categoryName: 'Laticínios e frios', unit: 'L', packageSize: '1', fullPriceCents: 589 },
  { name: 'Pão francês', categoryName: 'Padaria', unit: 'KG', packageSize: '1', fullPriceCents: 1590 },
  { name: 'Refrigerante', categoryName: 'Bebidas', unit: 'L', packageSize: '2', fullPriceCents: 899 },
  { name: 'Detergente', categoryName: 'Limpeza', unit: 'ML', packageSize: '500', fullPriceCents: 239 },
  { name: 'Shampoo', categoryName: 'Higiene e beleza', unit: 'ML', packageSize: '400', fullPriceCents: 1999 },
  { name: 'Ervilha congelada', categoryName: 'Congelados', unit: 'G', packageSize: '400', fullPriceCents: 769 },
  { name: 'Pilha', categoryName: 'Outros', unit: 'UNIT', packageSize: '4', fullPriceCents: 1290 },
];

export const STORE_NAMES = [
  'Mercado Central',
  'Padaria do Bairro',
  'Farmácia Saúde+',
] as const;

interface SlotItem {
  productName: string;
  quantity: number;
  discountCents: number;
}

interface PurchaseSlot {
  // 0 = mês corrente, -1 = mês anterior, -2 = dois meses antes (America/Sao_Paulo).
  monthOffset: 0 | -1 | -2;
  day: number;
  storeName: (typeof STORE_NAMES)[number] | null;
  status: 'CONFIRMED' | 'DRAFT';
  cashDiscountCents: number;
  items: SlotItem[];
}

const SLOTS: PurchaseSlot[] = [
  {
    monthOffset: -2, day: 1, storeName: 'Mercado Central', status: 'CONFIRMED', cashDiscountCents: 150,
    items: [
      { productName: 'Arroz', quantity: 1, discountCents: 200 },
      { productName: 'Leite', quantity: 2, discountCents: 0 },
      { productName: 'Detergente', quantity: 1, discountCents: 0 },
    ],
  },
  {
    monthOffset: -2, day: 14, storeName: null, status: 'CONFIRMED', cashDiscountCents: 0,
    items: [
      { productName: 'Banana', quantity: 1.25, discountCents: 0 },
      { productName: 'Pão francês', quantity: 0.5, discountCents: 0 },
    ],
  },
  {
    monthOffset: -2, day: 31, storeName: 'Farmácia Saúde+', status: 'CONFIRMED', cashDiscountCents: 300,
    items: [
      { productName: 'Shampoo', quantity: 1, discountCents: 500 },
      { productName: 'Pilha', quantity: 2, discountCents: 0 },
    ],
  },
  {
    monthOffset: -1, day: 1, storeName: 'Padaria do Bairro', status: 'CONFIRMED', cashDiscountCents: 0,
    items: [
      { productName: 'Pão francês', quantity: 1.5, discountCents: 0 },
      { productName: 'Leite', quantity: 1, discountCents: 0 },
    ],
  },
  {
    monthOffset: -1, day: 9, storeName: null, status: 'CONFIRMED', cashDiscountCents: 200,
    items: [
      { productName: 'Frango', quantity: 1.5, discountCents: 0 },
      { productName: 'Refrigerante', quantity: 2, discountCents: 100 },
    ],
  },
  {
    monthOffset: -1, day: 30, storeName: 'Mercado Central', status: 'CONFIRMED', cashDiscountCents: 0,
    items: [
      { productName: 'Arroz', quantity: 1, discountCents: 0 },
      { productName: 'Ervilha congelada', quantity: 2, discountCents: 0 },
    ],
  },
  {
    monthOffset: 0, day: 1, storeName: null, status: 'CONFIRMED', cashDiscountCents: 0,
    items: [
      { productName: 'Banana', quantity: 1.1, discountCents: 0 },
      { productName: 'Ervilha congelada', quantity: 1, discountCents: 0 },
    ],
  },
  {
    monthOffset: 0, day: 3, storeName: 'Mercado Central', status: 'CONFIRMED', cashDiscountCents: 120,
    items: [
      { productName: 'Frango', quantity: 1, discountCents: 0 },
      { productName: 'Detergente', quantity: 3, discountCents: 100 },
    ],
  },
  {
    // Rascunho: fica fora do resumo.
    monthOffset: 0, day: 1, storeName: 'Farmácia Saúde+', status: 'DRAFT', cashDiscountCents: 0,
    items: [
      { productName: 'Shampoo', quantity: 1, discountCents: 0 },
      { productName: 'Pilha', quantity: 1, discountCents: 0 },
    ],
  },
];

export interface PlannedItem extends DiscountedItem {
  productName: string;
  unit: UnitName;
  packageSize: string;
}

export interface PlannedPurchase {
  date: string; // YYYY-MM-DD, dia calendário em America/Sao_Paulo
  status: 'CONFIRMED' | 'DRAFT';
  storeName: string | null;
  cashDiscountCents: number;
  // Nulo em rascunho. Em confirmada: soma dos itens − desconto de caixa.
  paidTotalCents: number | null;
  items: PlannedItem[];
}

function productByName(name: string): ProductFixture {
  const product = PRODUCTS.find((p) => p.name === name);
  if (!product) throw new Error(`Produto fixo não cadastrado: ${name}`);
  return product;
}

// `today` é o dia calendário de hoje em America/Sao_Paulo (AAAA-MM-DD).
// Slots cujo dia não existe no mês, ou que cairiam no futuro, são pulados.
export function buildPurchasePlan(today: string): PlannedPurchase[] {
  const [todayYear, todayMonth, todayDay] = today.split('-').map(Number) as [
    number,
    number,
    number,
  ];
  const plan: PlannedPurchase[] = [];

  for (const slot of SLOTS) {
    const first = new Date(Date.UTC(todayYear, todayMonth - 1 + slot.monthOffset, 1));
    const year = first.getUTCFullYear();
    const month = first.getUTCMonth() + 1;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (slot.day > daysInMonth) continue;
    if (slot.monthOffset === 0 && slot.day > todayDay) continue;

    const items: PlannedItem[] = slot.items.map((item) => {
      const product = productByName(item.productName);
      return {
        productName: product.name,
        unit: product.unit,
        packageSize: product.packageSize,
        quantity: item.quantity,
        fullPriceCents: product.fullPriceCents,
        discountCents: item.discountCents,
      };
    });

    const confirmed = slot.status === 'CONFIRMED';
    plan.push({
      date: `${year}-${String(month).padStart(2, '0')}-${String(slot.day).padStart(2, '0')}`,
      status: slot.status,
      storeName: slot.storeName,
      cashDiscountCents: confirmed ? slot.cashDiscountCents : 0,
      paidTotalCents: confirmed
        ? sumItemsCents(items) - slot.cashDiscountCents
        : null,
      items,
    });
  }

  return plan;
}
