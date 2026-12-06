import { ApiError } from '../../../shared/http'
import type { DraftItem } from '../draftItem'

// O que estava na tela quando o envio saiu.
export interface SentForm {
  date: string
  storeName: string
  paidTotal: string
  items: DraftItem[]
}

export interface SendFailure {
  error: unknown
  sent: SentForm
}

const SENT_FIELDS = {
  date: 'date',
  storeName: 'storeName',
  paidTotalCents: 'paidTotal',
} as const

export interface PlacedFailure {
  // Sem resposta que garanta a recusa: a compra pode ter sido gravada.
  uncertain: boolean
  // Mensagem do topo, para o que não tem lugar na tela.
  top?: string
  date?: string
  storeName?: string
  paidTotal?: string
  items: Map<DraftItem, string>
}

// Leva cada mensagem da recusa ao campo ou item. Ela só vale para o que foi enviado:
// campo alterado e item editado ou removido deixam de mostrá-la.
export function placeFailure(failure: SendFailure | undefined, current: SentForm): PlacedFailure {
  const placed: PlacedFailure = { uncertain: false, items: new Map() }
  if (!failure) return placed

  const { error, sent } = failure
  if (!(error instanceof ApiError) || error.status >= 500) return { ...placed, uncertain: true }

  const unplaced: string[] = []
  for (const { field, messages } of error.details ?? []) {
    const message = messages.join(' ')
    // N é a posição na lista enviada; o próprio objeto identifica o item depois.
    const index = /^items\.(\d+)(\.|$)/.exec(field)?.[1]
    const item = index === undefined ? undefined : sent.items[Number(index)]

    if (item) {
      if (!current.items.includes(item)) continue
      const previous = placed.items.get(item)
      placed.items.set(item, previous ? `${previous} ${message}` : message)
    } else if (Object.hasOwn(SENT_FIELDS, field)) {
      const name = SENT_FIELDS[field as keyof typeof SENT_FIELDS]
      if (current[name] === sent[name]) placed[name] = message
    } else {
      unplaced.push(message)
    }
  }

  if (!error.details?.length) placed.top = error.message
  else if (unplaced.length > 0) placed.top = unplaced.join(' ')

  return placed
}
