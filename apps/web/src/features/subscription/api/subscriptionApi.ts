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

// Pagador como o Brick o entrega (campos opcionais no tipo do SDK). O e-mail é da conta, no servidor.
interface Payer {
  email?: string
  identification?: { type?: string; number?: string }
}

// O que o Brick entrega no onSubmit e que o Pyla aproveita. O valor não está aqui de propósito.
export interface CardFormData {
  token: string
  payment_method_id: string
  issuer_id?: string | number
  payer: Payer
}

export interface PaymentResult {
  orderId: string
  orderStatus: string
  paymentStatus: string
}

export interface PaymentConfig {
  publicKey: string
}

// Public Key do Mercado Pago, entregue pela API a quem tem sessão.
export function getPaymentConfig() {
  return request<PaymentConfig>('/payment-config')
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

// Estado atual do pedido, só do dono. O cliente HTTP já leva ao login em 401.
export function getOrder(orderId: string) {
  return request<SubscriptionOrder>(`/subscription-orders/${orderId}`)
}

export function isAlreadyActive(failure: unknown) {
  return failure instanceof ApiError && failure.status === 409
}

// Sem valor e sem e-mail no corpo: o servidor cobra o preço do pedido e usa o e-mail da conta.
export function payOrder(orderId: string, formData: CardFormData) {
  const { token, payment_method_id, issuer_id, payer } = formData
  const { identification } = payer
  return request<PaymentResult>(`/subscription-orders/${orderId}/payments`, {
    method: 'POST',
    body: {
      token,
      paymentMethodId: payment_method_id,
      ...(issuer_id ? { issuerId: String(issuer_id) } : {}),
      payer: { identification },
    },
  })
}
