const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

// O mês vem como AAAA-MM. Separar o texto, sem Date, evita o fuso mudar o mês.
export function formatMonthTitle(month: string) {
  const [year, number] = month.split('-')
  return `${MONTH_NAMES[Number(number) - 1]} de ${year}`
}

// Soma (ou subtrai) meses de um AAAA-MM com inteiros, sem Date.
export function shiftMonth(month: string, delta: number) {
  const [year, number] = month.split('-').map(Number)
  const index = year * 12 + (number - 1) + delta
  const newYear = Math.floor(index / 12)
  const newMonth = (index % 12) + 1
  return `${newYear}-${String(newMonth).padStart(2, '0')}`
}
