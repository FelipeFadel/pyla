import { describe, expect, it } from 'vitest'
import { parseCents, parseMillis } from '.'

describe('leitura de números', () => {
  it('lê preço em centavos e tamanho em milésimos', () => {
    expect(parseCents(' 8,5 ')).toBe(850)
    expect(parseMillis('1,005')).toBe(1005)
  })

  it('não lê ponto, sinal nem casas demais', () => {
    expect(parseCents('8.50')).toBeUndefined()
    expect(parseCents('8,505')).toBeUndefined()
    expect(parseMillis('-1')).toBeUndefined()
  })
})
