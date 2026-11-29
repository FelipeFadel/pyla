import { ApiError, request } from '../../../shared/http'

// Plano ativo como o GET /plans/available devolve: preço em reais.
export interface AvailablePlan {
  id: string
  name: string
  price: number
}

export interface SubscriptionOrder {
  id: string
  planId: string
  priceCents: number
  status: string
  expiresAt: string
  createdAt: string
}

export function listAvailablePlans() {
  return request<AvailablePlan[]>('/plans/available')
}

// 201 (pedido novo) e 200 (o pendente que já existia) chegam iguais aqui.
export function createOrder(planId: string) {
  return request<SubscriptionOrder>('/subscription-orders', {
    method: 'POST',
    body: { planId },
  })
}

export function isAlreadyActive(failure: unknown) {
  return failure instanceof ApiError && failure.status === 409
}
