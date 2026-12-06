import { describe, expect, it } from 'vitest'
import { formatMonthTitle, shiftMonth } from './monthFormat'

describe('formatMonthTitle', () => {
  it('escreve o mês por extenso em português', () => {
    expect(formatMonthTitle('2026-12')).toBe('dezembro de 2026')
    expect(formatMonthTitle('2026-03')).toBe('março de 2026')
  })
})

describe('shiftMonth', () => {
  it('volta um mês', () => {
    expect(shiftMonth('2026-12', -1)).toBe('2026-11')
  })

  it('atravessa a virada de ano para trás', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })

  it('avança um mês, inclusive na virada de ano', () => {
    expect(shiftMonth('2026-11', 1)).toBe('2026-12')
    expect(shiftMonth('2025-12', 1)).toBe('2026-01')
  })

  it('anda vários meses de uma vez', () => {
    expect(shiftMonth('2026-02', -14)).toBe('2024-12')
  })
})
