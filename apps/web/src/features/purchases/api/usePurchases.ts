import { useCallback, useEffect, useState } from 'react'
import { listPurchases, type PurchaseSummary } from './purchasesApi'

interface PurchasesState {
  data?: PurchaseSummary[]
  error?: Error
  loading: boolean
}

export function usePurchases() {
  const [state, setState] = useState<PurchasesState>({ loading: true })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let obsolete = false
    listPurchases()
      .then((data) => {
        if (!obsolete) setState({ data, loading: false })
      })
      .catch((error: unknown) => {
        if (!obsolete) {
          setState({
            error: error instanceof Error ? error : new Error('Algo deu errado. Tente novamente.'),
            loading: false,
          })
        }
      })
    return () => {
      obsolete = true
    }
  }, [attempt])

  const refetch = useCallback(() => {
    setState({ loading: true })
    setAttempt((n) => n + 1)
  }, [])

  return { ...state, refetch }
}
