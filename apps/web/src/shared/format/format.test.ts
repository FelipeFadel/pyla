import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatDate, formatDayAndMonth, formatMoney } from '.'

afterEach(() => vi.unstubAllEnvs())

describe('formatMoney', () => {
  it('formata centavos como reais', () => {
    expect(formatMoney(123456)).toMatch(/^R\$\s1\.234,56$/)
    expect(formatMoney(850)).toMatch(/^R\$\s8,50$/)
    expect(formatMoney(0)).toMatch(/^R\$\s0,00$/)
  })
})

describe('datas AAAA-MM-DD', () => {
  it('formata como DD/MM/AAAA', () => {
    expect(formatDate('2026-11-24')).toBe('24/11/2026')
  })

  it('separa o dia e o mês abreviado', () => {
    expect(formatDayAndMonth('2026-01-05')).toEqual({ day: '05', month: 'jan' })
    expect(formatDayAndMonth('2026-12-31')).toEqual({ day: '31', month: 'dez' })
  })

  it('não desloca o dia em fuso atrás de UTC', () => {
    vi.stubEnv('TZ', 'America/Sao_Paulo')
    // Confirma que o fuso vale: lida como Date, a data cairia no dia anterior.
    expect(new Date('2026-10-01').getDate()).toBe(30)

    expect(formatDate('2026-10-01')).toBe('01/10/2026')
    expect(formatDayAndMonth('2026-10-01')).toEqual({ day: '01', month: 'out' })
  })
})
