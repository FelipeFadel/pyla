import { useEffect, useRef, useState } from 'react'
import { createPurchase, type NewPurchase, type PurchaseDetail } from './purchasesApi'

// Um envio por vez: a trava é uma ref porque dois cliques podem chegar antes do redesenho.
export function useCreatePurchase() {
  const sendingRef = useRef(false)
  const [sending, setSending] = useState(false)
  const mountedRef = useRef(false)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Devolve undefined quando já há um envio em andamento ou a tela já foi deixada.
  // onCreated roda sempre que a compra é gravada, mesmo sem a tela.
  async function create(
    purchase: NewPurchase,
    onCreated?: () => void,
  ): Promise<PurchaseDetail | undefined> {
    if (sendingRef.current) return undefined
    sendingRef.current = true
    setSending(true)
    try {
      const created = await createPurchase(purchase)
      onCreated?.()
      return mountedRef.current ? created : undefined
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  return { create, sending }
}
