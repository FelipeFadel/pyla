import { useCallback, useEffect, useState } from 'react'
import { getSummary, type Summary } from './summaryApi'

// A resposta guarda o mês a que pertence (key): a de outro mês não vale.
interface SummaryState {
  key?: string
  data?: Summary
  error?: Error
}

// Sem month, vale o mês corrente.
export function useSummary(month?: string) {
  const requestKey = month ?? ''
  const [state, setState] = useState<SummaryState>({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let obsolete = false
    getSummary(month || undefined)
      .then((data) => {
        if (!obsolete) setState({ key: requestKey, data })
      })
      .catch((error: unknown) => {
        if (!obsolete) {
          setState({
            key: requestKey,
            error: error instanceof Error ? error : new Error('Algo deu errado. Tente novamente.'),
          })
        }
      })
    return () => {
      obsolete = true
    }
  }, [attempt, month, requestKey])

  const refetch = useCallback(() => {
    setState({})
    setAttempt((n) => n + 1)
  }, [])

  const loading = state.key !== requestKey
  return {
    data: loading ? undefined : state.data,
    error: loading ? undefined : state.error,
    loading,
    refetch,
  }
}
