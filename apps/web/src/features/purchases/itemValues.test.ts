import { describe, expect, it } from 'vitest'
import {
  centsToText,
  itemValueCents,
  millisToText,
  parseCents,
  parseMillis,
} from './itemValues'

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

describe('texto para editar', () => {
  it.each([
    [850, '8,50'],
    [7, '0,07'],
    [123450, '1234,50'],
  ])('escreve %i centavos como %j, sem separador de milhar', (cents, text) => {
    expect(centsToText(cents)).toBe(text)
    expect(parseCents(text)).toBe(cents)
  })

  it.each([
    [2000, '2'],
    [1005, '1,005'],
    [9999999, '9999,999'],
  ])('escreve %i milésimos como %j', (millis, text) => {
    expect(millisToText(millis)).toBe(text)
    expect(parseMillis(text)).toBe(millis)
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
