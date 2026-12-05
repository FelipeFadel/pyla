import { describe, expect, it } from 'vitest'
import { todayInSaoPaulo } from './today'

describe('todayInSaoPaulo', () => {
  it('dá o dia de America/Sao_Paulo em AAAA-MM-DD, não o de UTC', () => {
    expect(todayInSaoPaulo(new Date('2027-01-01T02:59:00Z'))).toBe('2026-12-31')
    expect(todayInSaoPaulo(new Date('2027-01-01T03:00:00Z'))).toBe('2027-01-01')
  })
})
