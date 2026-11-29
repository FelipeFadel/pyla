import { vi } from 'vitest'
import { jsonResponse, stubFetch } from '../../auth/pages/testHelpers'

export const PUBLIC_KEY = 'TEST-public-key'
export const ACCOUNT_EMAIL = 'ana@exemplo.com'

// A rota /payment-config responde por URL, fora da fila.
// O mock devolvido só enxerga as demais chamadas, na ordem, como nos testes da tela.
export function stubSubscriptionFetch(...responses: Array<Response | Error>) {
  const queue = stubFetch(...responses)
  // Para trocar a resposta de GET /payment-config: config.mockImplementationOnce(() => ...).
  const config = vi.fn((): Response | Error => jsonResponse(200, { data: { publicKey: PUBLIC_KEY } }))
  const router = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/payment-config')) {
      const result = config()
      if (result instanceof Error) throw result
      return result
    }
    return queue(url, init)
  })
  vi.stubGlobal('fetch', router)
  return Object.assign(queue, { router, config })
}
