import { describe, expect, it } from 'vitest'
import { EMPTY_ITEM_FIELDS, readItem } from './itemForm'

const typed = { ...EMPTY_ITEM_FIELDS, quantity: '2', packageSize: '5', fullPrice: '10,00' }

describe('item de um produto já registrado', () => {
  it('guarda o productId e usa a categoria do produto, sem pedir outra', () => {
    const product = { id: 'p1', name: 'Arroz Branco', category: { id: 'c2', name: 'Mercearia' } }

    const result = readItem({ ...typed, name: product.name, product }, [])

    expect(result).toMatchObject({
      item: { productId: 'p1', categoryId: 'c2', categoryName: 'Mercearia' },
    })
  })

  it('o produto novo vai sem productId', () => {
    const result = readItem({ ...typed, name: 'Arroz', categoryId: 'c2' }, [
      { id: 'c2', name: 'Mercearia' },
    ])

    expect('item' in result && result.item.productId).toBeUndefined()
  })
})
