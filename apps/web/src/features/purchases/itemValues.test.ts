import { describe, expect, it } from 'vitest'
import { itemValueCents, parseCents, parseMillis } from './itemValues'

describe('parseCents', () => {
  it.each([
    ['8,50', 850],
    ['8,5', 850],
    ['8', 800],
    ['0,07', 7],
    [' 19,90 ', 1990],
  ])('lê %j como %i centavos', (text, cents) => {
    expect(parseCents(text)).toBe(cents)
  })

  it.each(['', 'abc', '8.50', '8,505', '-1', '8,', ',5'])('não lê %j', (text) => {
    expect(parseCents(text)).toBeUndefined()
  })
})

describe('parseMillis', () => {
  it.each([
    ['2', 2000],
    ['1,5', 1500],
    ['1,005', 1005],
    ['0,001', 1],
  ])('lê %j como %i milésimos', (text, millis) => {
    expect(parseMillis(text)).toBe(millis)
  })

  it.each(['', 'um', '1.5', '1,0005', '-2'])('não lê %j', (text) => {
    expect(parseMillis(text)).toBeUndefined()
  })
})

describe('itemValueCents', () => {
  const value = (fullPriceCents: number, quantityMillis: number, discountCents = 0) =>
    itemValueCents({ fullPriceCents, quantityMillis, discountCents })

  it('multiplica o preço cheio pela quantidade e tira o desconto', () => {
    expect(value(500, 2000, 150)).toBe(850)
  })

  it('arredonda meio centavo para cima, como a API', () => {
    expect(value(333, 1500)).toBe(500)
    expect(value(100, 1005)).toBe(101)
  })

  it('arredonda para baixo abaixo do meio centavo', () => {
    expect(value(999, 333)).toBe(333)
    expect(value(100, 4)).toBe(0)
  })
})
