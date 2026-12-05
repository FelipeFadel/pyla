const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function formatMoney(cents: number) {
  return brl.format(cents / 100)
}

// As datas vêm como AAAA-MM-DD. Separar o texto, sem Date, evita o fuso mudar o dia.
export function formatDate(date: string) {
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

export function formatDayAndMonth(date: string) {
  const [, month, day] = date.split('-')
  return { day, month: MONTHS[Number(month) - 1] }
}
