// Lê "8,5" como o inteiro na menor unidade (850 com duas casas). Texto que não é um
// número sem sinal, com vírgula e no máximo `places` casas, dá undefined.
function parseScaled(text: string, places: number): number | undefined {
  const match = /^(\d+)(?:,(\d+))?$/.exec(text.trim())
  if (!match) return undefined
  const [, whole, fraction = ''] = match
  if (fraction.length > places) return undefined
  return Number(whole + fraction.padEnd(places, '0'))
}

export function parseCents(text: string) {
  return parseScaled(text, 2)
}

export function parseMillis(text: string) {
  return parseScaled(text, 3)
}

// O caminho de volta de parseMillis.
export function millisToText(millis: number) {
  return String(millis / 1000).replace('.', ',')
}
