import { describe, expect, it } from 'vitest'
import { readPackageSize, readPrice } from '.'

describe('preço e tamanho da embalagem', () => {
  it('lê o preço em centavos e o tamanho em milésimos', () => {
    expect(readPrice('8,50')).toBe(850)
    expect(readPackageSize('1,5')).toBe(1500)
  })

  it('devolve a mensagem do que há de errado', () => {
    expect(readPrice(' ')).toBe('Informe o preço.')
    expect(readPrice('-1')).toBe('O preço deve ser maior que zero.')
    expect(readPackageSize('0')).toBe('O tamanho da embalagem deve ser maior que zero.')
    expect(readPackageSize('100000')).toBe(
      'O tamanho da embalagem deve ser no máximo 99999,999.',
    )
  })
})
