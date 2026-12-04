import { useEffect, useRef } from 'react'
import { ApiError } from '../../../shared/http'
import { getOrder } from './subscriptionApi'

export const POLLING_INTERVAL_MS = 3000

// Consulta o pedido a cada 3 s até ele sair de PENDING e avisa o estado final uma vez.
// Erro de rede ou 5xx: tenta de novo no próximo ciclo. 401: o cliente HTTP leva ao login, então para.
export function useOrderStatus(orderId: string, onSettled: (status: string) => void) {
  const settled = useRef(onSettled)
  useEffect(() => {
    settled.current = onSettled
  })

  useEffect(() => {
    let active = true
    const timer = setInterval(async () => {
      try {
        const { status } = await getOrder(orderId)
        if (!active || status === 'PENDING') return
        clearInterval(timer)
        settled.current(status)
      } catch (failure) {
        if (failure instanceof ApiError && failure.status === 401) clearInterval(timer)
      }
    }, POLLING_INTERVAL_MS)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [orderId])
}
