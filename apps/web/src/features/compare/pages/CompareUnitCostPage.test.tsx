import { render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import CompareUnitCostPage from './CompareUnitCostPage'

function product(number: 1 | 2) {
  return within(screen.getByRole('group', { name: `Produto ${number}` }))
}

async function fill(
  user: UserEvent,
  number: 1 | 2,
  price: string,
  packageSize: string,
  unit: string,
) {
  const fields = product(number)
  await user.selectOptions(fields.getByLabelText('Unidade'), unit)
  await user.type(fields.getByLabelText('Preço (R$)'), price)
  await user.type(fields.getByLabelText('Tamanho da embalagem'), packageSize)
}

function expectCost(number: 1 | 2, cost: string, cheapest: boolean) {
  expect(product(number).getByText(cost)).toBeInTheDocument()
  expect(product(number).queryByText('Mais barato') !== null).toBe(cheapest)
}

function expectNoResult() {
  expect(screen.queryByText(/R\$.*\//)).not.toBeInTheDocument()
  expect(screen.queryByText('Mais barato')).not.toBeInTheDocument()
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

  it('mostra o custo por kg e destaca o mais barato, sem botão', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)

    await fill(user, 1, '5,00', '1', 'kg')
    await fill(user, 2, '3,00', '500', 'g')

    expectCost(1, 'R$ 5,00/kg', true)
    expectCost(2, 'R$ 6,00/kg', false)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('mostra o custo por litro quando há mL e L', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)

    await fill(user, 1, '4,00', '500', 'mL')
    await fill(user, 2, '6,00', '1,5', 'L')

    expectCost(1, 'R$ 8,00/L', false)
    expectCost(2, 'R$ 4,00/L', true)
  })

  it('mostra o custo por unidade e destaca a cartela de 12', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)

    await fill(user, 1, '12,00', '12', 'unidade')
    await fill(user, 2, '12,00', '10', 'unidade')

    expectCost(1, 'R$ 1,00/unidade', true)
    expectCost(2, 'R$ 1,20/unidade', false)
  })

  it('não mostra resultado enquanto faltar campo', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)

    await fill(user, 1, '5,00', '1', 'kg')
    await user.type(product(2).getByLabelText('Preço (R$)'), '3,00')

    expectNoResult()
  })

  it('não mostra custos entre famílias diferentes', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)

    await fill(user, 1, '5,00', '1', 'kg')
    await fill(user, 2, '3,00', '1', 'L')

    expectNoResult()
  })
})
