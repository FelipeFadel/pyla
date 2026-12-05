import type { Unit } from './api/purchasesApi'

// Item já lançado no formulário e ainda não enviado. Inteiros: centavos e milésimos.
export interface DraftItem {
  name: string
  categoryId: string
  categoryName: string
  quantityMillis: number
  packageSizeMillis: number
  unit: Unit
  fullPriceCents: number
  discountCents: number
}
