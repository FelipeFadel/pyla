import { request } from '../../../shared/http'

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
