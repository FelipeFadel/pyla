import { useCallback, useEffect, useState } from 'react'
import { searchProducts, type ProductSummary } from './purchasesApi'

// Espera depois da última tecla antes de buscar.
const DEBOUNCE_MS = 300

interface ProductSearchState {
  term: string
  data?: ProductSummary[]
  error?: Error
  loading: boolean
}

// Termo vazio não busca nada.
export function useProductSearch(term: string) {
  const [state, setState] = useState<ProductSearchState>({ term, loading: Boolean(term) })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!term) return
    let obsolete = false
    const timer = setTimeout(() => {
      searchProducts(term)
        .then((data) => {
          if (!obsolete) setState({ term, data, loading: false })
        })
        .catch((error: unknown) => {
          if (!obsolete) {
            setState({
              term,
              error: error instanceof Error ? error : new Error('Algo deu errado. Tente novamente.'),
              loading: false,
            })
          }
        })
    }, DEBOUNCE_MS)
    return () => {
      obsolete = true
      clearTimeout(timer)
    }
  }, [term, attempt])

  const refetch = useCallback(() => {
    setState({ term, loading: Boolean(term) })
    setAttempt((n) => n + 1)
  }, [term])

  // O que foi carregado para outro termo não vale para este.
  const current: ProductSearchState =
    state.term === term ? state : { term, loading: Boolean(term) }

  return { data: current.data, error: current.error, loading: current.loading, refetch }
}
