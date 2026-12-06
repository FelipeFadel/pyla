import type { Unit } from './api/purchasesApi'

export const UNIT_LABELS: Record<Unit, string> = {
  KG: 'kg',
  G: 'g',
  L: 'L',
  ML: 'mL',
  UNIT: 'un',
}

// Quantidade e tamanho aceitam até 3 casas decimais.
export const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 })
