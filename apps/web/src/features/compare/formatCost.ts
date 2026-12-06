import { formatMoney } from '../../shared/format'

const brlFourPlaces = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
})

export function formatCost(cents: number, decimals: 2 | 4) {
  return decimals === 4 ? brlFourPlaces.format(cents / 100) : formatMoney(cents)
}
