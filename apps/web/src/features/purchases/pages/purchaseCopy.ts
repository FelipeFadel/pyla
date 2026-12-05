import type { SentForm } from './placeFailure'

// Cópia do formulário no navegador, uma por usuário. Nada aqui chama a API.
// TODO #44: o rascunho vive só no navegador; o servidor como fonte da verdade
// (architecture.md §5.4) é premissa da spec, com Issue a abrir (US02, rascunho no servidor).

const keyOf = (userId: string) => `pyla:compra:${userId}`

// Devolve o texto gravado, ou undefined quando o navegador não deixa guardar.
export function savePurchaseCopy(userId: string, form: SentForm): string | undefined {
  try {
    const copy = JSON.stringify({ savedAt: Date.now(), form })
    localStorage.setItem(keyOf(userId), copy)
    return copy
  } catch {
    return undefined
  }
}

// Só apaga se a cópia ainda for a informada: outro formulário pode ter gravado depois.
export function discardPurchaseCopy(userId: string, copy: string | undefined) {
  try {
    if (localStorage.getItem(keyOf(userId)) === copy) localStorage.removeItem(keyOf(userId))
  } catch {
    // Sem acesso ao armazenamento não há o que apagar.
  }
}
