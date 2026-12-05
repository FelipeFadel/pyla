import { useCallback, useEffect, useState } from 'react'
import { getPurchase, type PurchaseDetail } from './purchasesApi'

interface PurchaseState {
  id: string
  data?: PurchaseDetail
  error?: Error
  loading: boolean
}

export function usePurchase(id: string) {
  const [state, setState] = useState<PurchaseState>({ id, loading: true })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let obsolete = false
    getPurchase(id)
      .then((data) => {
        if (!obsolete) setState({ id, data, loading: false })
      })
      .catch((error: unknown) => {
        if (!obsolete) {
          setState({
            id,
            error: error instanceof Error ? error : new Error('Algo deu errado. Tente novamente.'),
            loading: false,
          })
        }
      })
    return () => {
      obsolete = true
    }
  }, [id, attempt])

  const refetch = useCallback(() => {
    setState({ id, loading: true })
    setAttempt((n) => n + 1)
  }, [id])

  // O que foi carregado para outro id não vale para este.
  const current: PurchaseState = state.id === id ? state : { id, loading: true }

  return { data: current.data, error: current.error, loading: current.loading, refetch }
}
