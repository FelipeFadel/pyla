import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import CompareUnitCostPage from './CompareUnitCostPage'

function product(number: 1 | 2) {
  return within(screen.getByRole('group', { name: `Produto ${number}` }))
}

function expectBlank(number: 1 | 2) {
  const fields = product(number)
  expect(fields.getByLabelText('Nome (opcional)')).toHaveValue('')
  expect(fields.getByLabelText('Preço (R$)')).toHaveValue('')
  expect(fields.getByLabelText('Tamanho da embalagem')).toHaveValue('')
  expect(fields.getByLabelText('Unidade')).toHaveDisplayValue('g')
}

describe('CompareUnitCostPage', () => {
  it('mostra dois produtos em branco', () => {
    render(<CompareUnitCostPage />)

    expectBlank(1)
    expectBlank(2)
  })

  it('oferece as unidades g, kg, mL, L e unidade', () => {
    render(<CompareUnitCostPage />)

    const options = within(product(1).getByLabelText('Unidade')).getAllByRole('option')
    expect(options.map((option) => option.textContent)).toEqual(['g', 'kg', 'mL', 'L', 'unidade'])
    expect(options.map((option) => option.getAttribute('value'))).toEqual([
      'G',
      'KG',
      'ML',
      'L',
      'UNIT',
    ])
  })

  it('volta em branco quando a tela é montada de novo', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<CompareUnitCostPage />)

    await user.type(product(1).getByLabelText('Nome (opcional)'), 'Açúcar')
    await user.type(product(1).getByLabelText('Preço (R$)'), '5,00')
    await user.type(product(1).getByLabelText('Tamanho da embalagem'), '1')
    await user.selectOptions(product(1).getByLabelText('Unidade'), 'kg')

    expect(product(1).getByLabelText('Preço (R$)')).toHaveValue('5,00')
    expect(product(1).getByLabelText('Unidade')).toHaveDisplayValue('kg')
    expect(product(2).getByLabelText('Preço (R$)')).toHaveValue('')

    unmount()
    render(<CompareUnitCostPage />)

    expectBlank(1)
    expectBlank(2)
  })
})
