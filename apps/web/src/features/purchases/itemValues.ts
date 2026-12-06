// Contas do item só com inteiros: dinheiro em centavos, quantidade e tamanho em milésimos.

// A leitura do que é digitado é a mesma da comparação de preços e mora em shared/.
export { parseCents, parseMillis } from '../../shared/format'

// O caminho de volta, para editar: o texto que parseCents e parseMillis leem.
export function centsToText(cents: number) {
  return (cents / 100).toFixed(2).replace('.', ',')
}

export function millisToText(millis: number) {
  return String(millis / 1000).replace('.', ',')
}

interface PricedItem {
  fullPriceCents: number
  quantityMillis: number
  discountCents: number
}

// Mesma conta da API: preço cheio × quantidade, meio centavo para cima, menos o desconto.
export function itemValueCents({ fullPriceCents, quantityMillis, discountCents }: PricedItem) {
  return Math.floor((fullPriceCents * quantityMillis + 500) / 1000) - discountCents
}
