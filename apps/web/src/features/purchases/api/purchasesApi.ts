import { request } from '../../../shared/http'
import type { DraftItem } from '../draftItem'

// Compra como o GET /purchases a resume: data em AAAA-MM-DD e total em centavos.
export interface PurchaseSummary {
  id: string
  date: string
  store: { id: string; name: string } | null
  totalCents: number
  itemsCount: number
}

// Já vem da mais recente para a mais antiga.
export function listPurchases() {
  return request<PurchaseSummary[]>('/purchases')
}

export type Unit = 'KG' | 'G' | 'L' | 'ML' | 'UNIT'

export interface PurchaseItem {
  id: string
  product: { id: string; name: string; category: { id: string; name: string } }
  quantity: number
  packageSize: number
  unit: Unit
  fullPriceCents: number
  discountCents: number
  // Valor do item já com o desconto.
  valueCents: number
}

// Compra como o GET /purchases/:id a devolve, com os totais calculados pela API.
export interface PurchaseDetail {
  id: string
  date: string
  store: { id: string; name: string } | null
  items: PurchaseItem[]
  itemsTotalCents: number
  cashDiscountCents: number
  totalCents: number
}

export function getPurchase(id: string) {
  return request<PurchaseDetail>(`/purchases/${encodeURIComponent(id)}`)
}

export interface Category {
  id: string
  name: string
}

// Categorias fixas do sistema, já em ordem alfabética.
export function listCategories() {
  return request<Category[]>('/categories')
}

export interface ProductSummary {
  id: string
  name: string
  category: Category
}

// Produtos da pessoa cujo nome contém o termo, em ordem alfabética (até 20).
export function searchProducts(term: string) {
  return request<ProductSummary[]>(`/products?search=${encodeURIComponent(term)}`)
}

export interface NewPurchase {
  date: string
  storeName: string
  // Ausente quando a pessoa não informou o total.
  paidTotalCents?: number
  items: DraftItem[]
}

// Produto registrado vai só pelo id: a API recusa productId junto de name e categoryId.
function toItemBody(item: DraftItem) {
  return {
    ...(item.productId
      ? { productId: item.productId }
      : { name: item.name, categoryId: item.categoryId }),
    quantity: item.quantityMillis / 1000,
    packageSize: item.packageSizeMillis / 1000,
    unit: item.unit,
    fullPriceCents: item.fullPriceCents,
    discountCents: item.discountCents,
  }
}

export function createPurchase({ date, storeName, paidTotalCents, items }: NewPurchase) {
  return request<PurchaseDetail>('/purchases', {
    method: 'POST',
    // Chave undefined não entra no JSON: loja e total em branco são omitidos.
    body: {
      date,
      storeName: storeName.trim() || undefined,
      paidTotalCents,
      items: items.map(toItemBody),
    },
  })
}
