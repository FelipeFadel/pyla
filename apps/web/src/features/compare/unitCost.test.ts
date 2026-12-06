import { describe, expect, it } from 'vitest'
import { compareUnitCost, type Unit } from './unitCost'

const pack = (price: string, packageSize: string, unit: Unit) => ({ price, packageSize, unit })

describe('compareUnitCost', () => {
  it('compara g e kg pelo custo por quilo', () => {
    expect(compareUnitCost([pack('5,00', '1', 'KG'), pack('3,00', '500', 'G')])).toEqual({
      referenceUnit: 'kg',
      costsCents: [500, 600],
      cheapestIndexes: [0],
      decimals: 2,
    })
  })

  it('compara mL e L pelo custo por litro', () => {
    expect(compareUnitCost([pack('4,00', '500', 'ML'), pack('6,00', '1,5', 'L')])).toEqual({
      referenceUnit: 'L',
      costsCents: [800, 400],
      cheapestIndexes: [1],
      decimals: 2,
    })
  })

  it('compara contagens pelo custo por unidade', () => {
    expect(compareUnitCost([pack('12,00', '12', 'UNIT'), pack('12,00', '10', 'UNIT')])).toEqual({
      referenceUnit: 'unidade',
      costsCents: [100, 120],
      cheapestIndexes: [0],
      decimals: 2,
    })
  })

  it('escolhe o mais barato pelo valor exato, não pelo arredondado', () => {
    const result = compareUnitCost([pack('10,00', '3', 'KG'), pack('3,33', '1', 'KG')])

    // R$ 3,3333…/kg contra R$ 3,33/kg: iguais com 2 casas.
    expect(result).toMatchObject({ cheapestIndexes: [1] })
  })

  it('aponta todos os empatados no menor custo exato, entre vários produtos', () => {
    const result = compareUnitCost([
      pack('5,00', '500', 'G'),
      pack('12,00', '1', 'KG'),
      pack('10,00', '1', 'KG'),
      pack('0,01', '1', 'G'),
    ])

    expect(result).toMatchObject({ cheapestIndexes: [0, 2, 3], decimals: 2 })
  })

  it('não conta como empate a igualdade entre os mais caros', () => {
    const result = compareUnitCost([
      pack('9,00', '1', 'KG'),
      pack('9,00', '1', 'KG'),
      pack('5,00', '1', 'KG'),
    ])

    expect(result).toMatchObject({ cheapestIndexes: [2], decimals: 2 })
  })

  it('pede 4 casas quando custos diferentes se confundem com 2, mesmo fora do menor', () => {
    const result = compareUnitCost([
      pack('1,00', '1', 'KG'),
      pack('10,00', '3', 'KG'),
      pack('3,33', '1', 'KG'),
    ])

    expect(result).toMatchObject({ cheapestIndexes: [0], decimals: 4 })
  })

  it.each([
    ['preço vazio', pack('', '1', 'KG')],
    ['preço não numérico', pack('abc', '1', 'KG')],
    ['preço zero', pack('0', '1', 'KG')],
    ['tamanho vazio', pack('5,00', '', 'KG')],
    ['tamanho zero', pack('5,00', '0', 'KG')],
    ['número grande demais para a conta exata', pack('5,00', '9'.repeat(400), 'KG')],
    ['preço acima do limite', pack('100000,01', '1', 'KG')],
    ['tamanho acima do limite', pack('5,00', '100000', 'KG')],
  ])('não calcula com %s', (_, invalid) => {
    expect(compareUnitCost([pack('5,00', '1', 'KG'), invalid])).toBeUndefined()
  })

  it.each([
    ['KG', 'L'],
    ['G', 'UNIT'],
    ['ML', 'UNIT'],
  ] as const)('recusa famílias diferentes (%s e %s)', (first, second) => {
    expect(compareUnitCost([pack('5,00', '1', first), pack('5,00', '1', second)])).toBe(
      'incompatible',
    )
  })

  it('não acusa famílias diferentes enquanto faltar campo', () => {
    expect(compareUnitCost([pack('5,00', '1', 'KG'), pack('', '1', 'L')])).toBeUndefined()
  })

  it('não calcula com contagem fracionada', () => {
    expect(
      compareUnitCost([pack('5,00', '12', 'UNIT'), pack('5,00', '1,5', 'UNIT')]),
    ).toBeUndefined()
  })
})
