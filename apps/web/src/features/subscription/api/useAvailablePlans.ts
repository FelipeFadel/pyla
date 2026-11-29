import { useCallback, useEffect, useState } from 'react'
import { listAvailablePlans, type AvailablePlan } from './subscriptionApi'

interface AvailablePlansState {
  data?: AvailablePlan[]
  error?: Error
  loading: boolean
}

export function useAvailablePlans() {
  const [state, setState] = useState<AvailablePlansState>({ loading: true })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let obsolete = false
    listAvailablePlans()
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
