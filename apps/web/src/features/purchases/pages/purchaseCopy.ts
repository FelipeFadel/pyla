import { todayInSaoPaulo } from '../../../shared/format'
import { UNIT_LABELS } from '../units'
import type { SentForm } from './placeFailure'

// Cópia do formulário no navegador, uma por usuário. Nada aqui chama a API.
// TODO #44: o rascunho vive só no navegador; o servidor como fonte da verdade
// (architecture.md §5.4) é premissa da spec, com Issue a abrir (US02, rascunho no servidor).

const keyOf = (userId: string) => `pyla:compra:${userId}`

// Prazo contado da última alteração.
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export interface PurchaseCopy {
  form: SentForm
  // O texto como está guardado, para o discardPurchaseCopy.
  raw: string
}

type Fields = Record<string, unknown>

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null

const areTexts = (value: Fields, keys: string[]) =>
  keys.every((key) => typeof value[key] === 'string')

const areIntegers = (value: Fields, keys: string[]) =>
  keys.every((key) => Number.isSafeInteger(value[key]))

function isItem(item: unknown) {
  return (
    isObject(item) &&
    areTexts(item, ['name', 'categoryId', 'categoryName', 'unit']) &&
    Object.hasOwn(UNIT_LABELS, item.unit as string) &&
    (item.productId === undefined || typeof item.productId === 'string') &&
    areIntegers(item, [
      'id',
      'quantityMillis',
      'packageSizeMillis',
      'fullPriceCents',
      'discountCents',
    ])
  )
}

function isForm(form: unknown): form is SentForm {
  return (
    isObject(form) &&
    areTexts(form, ['date', 'storeName', 'paidTotal']) &&
    Array.isArray(form.items) &&
    form.items.every(isItem) &&
    // O id identifica o item na lista: repetido, editar e remover pegariam dois.
    new Set(form.items.map((item: Fields) => item.id)).size === form.items.length
  )
}

// Só vale oferecer a cópia legível, no prazo e com algo lançado. A data conta quando não é
// a de hoje nem a do dia da gravação, que é a que o formulário já trazia.
function readForm(raw: string): SentForm | undefined {
  let copy: unknown
  try {
    copy = JSON.parse(raw)
  } catch {
    return undefined
  }
  if (!isObject(copy) || typeof copy.savedAt !== 'number') return undefined
  if (Date.now() - copy.savedAt > MAX_AGE_MS || !isForm(copy.form)) return undefined
  const { date, storeName, paidTotal, items } = copy.form
  const dateChanged = date !== todayInSaoPaulo() && date !== todayInSaoPaulo(new Date(copy.savedAt))
  return items.length > 0 || storeName.trim() || paidTotal.trim() || dateChanged
    ? copy.form
    : undefined
}

// A cópia a oferecer. A que não vale a pergunta é apagada aqui.
export function loadPurchaseCopy(userId: string): PurchaseCopy | undefined {
  try {
    const raw = localStorage.getItem(keyOf(userId))
    if (raw === null) return undefined
    const form = readForm(raw)
    if (form) return { form, raw }
    removePurchaseCopy(userId)
  } catch {
    // Sem acesso ao armazenamento não há retomada.
  }
  return undefined
}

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

export function removePurchaseCopy(userId: string) {
  try {
    localStorage.removeItem(keyOf(userId))
  } catch {
    // Sem acesso ao armazenamento não há o que apagar.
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
