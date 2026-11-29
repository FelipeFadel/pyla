import { useCallback, useEffect, useState } from 'react'
import { getPaymentConfig, type PaymentConfig } from './subscriptionApi'

interface PaymentConfigState {
  data?: PaymentConfig
  error?: Error
  loading: boolean
}

// Busca a Public Key na API uma vez por montagem do formulário.
export function usePaymentConfig() {
  const [state, setState] = useState<PaymentConfigState>({ loading: true })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let obsolete = false
    getPaymentConfig()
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
