const saoPaulo = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

// Dia de hoje em America/Sao_Paulo, como AAAA-MM-DD, qualquer que seja o fuso do aparelho.
export function todayInSaoPaulo(now = new Date()) {
  const parts = Object.fromEntries(saoPaulo.formatToParts(now).map((p) => [p.type, p.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}
