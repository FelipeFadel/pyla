import { request } from '../../../shared/http'

// Linha de categoria ou de loja; a loja ausente (RN09) vem com name nulo.
export interface SummaryLine {
  name: string | null
  subtotalCents: number
}

// Resumo como o GET /summary o devolve: dinheiro em centavos, mês em AAAA-MM.
export interface Summary {
  month: string
  totalCents: number
  // Zero ou negativo.
  cashDiscountCents: number
  categories: SummaryLine[]
  stores: SummaryLine[]
}

// Sem mês (AAAA-MM), a API devolve o mês corrente. Listas já ordenadas pela API.
export function getSummary(month?: string) {
  return request<Summary>(month ? `/summary?month=${month}` : '/summary')
}
