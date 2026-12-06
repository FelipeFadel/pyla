import { useCallback, useEffect, useState } from 'react'
import { getSummary, type Summary } from './summaryApi'

interface SummaryState {
  data?: Summary
  error?: Error
  loading: boolean
}

export function useSummary() {
  const [state, setState] = useState<SummaryState>({ loading: true })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let obsolete = false
    getSummary()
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
