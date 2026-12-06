import type { Unit } from './api/purchasesApi'

// Item já lançado no formulário e ainda não enviado. Inteiros: centavos e milésimos.
export interface DraftItem {
  // Identifica o item na lista; não vai para a API.
  id: number
  name: string
  // Só no item de um produto já registrado.
  productId?: string
  categoryId: string
  categoryName: string
  quantityMillis: number
  packageSizeMillis: number
  unit: Unit
  fullPriceCents: number
  discountCents: number
}
