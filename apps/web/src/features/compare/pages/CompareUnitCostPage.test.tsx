import { render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import CompareUnitCostPage from './CompareUnitCostPage'

function product(number: number) {
  return within(screen.getByRole('group', { name: `Produto ${number}` }))
}

async function fill(
  user: UserEvent,
  number: number,
  price: string,
  packageSize: string,
  unit: string,
) {
  const fields = product(number)
  await user.selectOptions(fields.getByLabelText('Unidade'), unit)
  await user.type(fields.getByLabelText('Preço (R$)'), price)
  await user.type(fields.getByLabelText('Tamanho da embalagem'), packageSize)
}

function expectCost(number: number, cost: string, cheapest: boolean) {
  expect(product(number).getByText(cost)).toBeInTheDocument()
  expect(product(number).queryByText('Mais barato') !== null).toBe(cheapest)
}

function expectNoResult() {
  expect(screen.queryByText(/R\$.*\//)).not.toBeInTheDocument()
  expect(screen.queryByText('Mais barato')).not.toBeInTheDocument()
}

function productCount() {
  return screen.getAllByRole('group', { name: /^Produto \d+$/ }).length
}

function addButton() {
  return screen.queryByRole('button', { name: 'Adicionar produto' })
}

function removeButton(number: number) {
  return screen.queryByRole('button', { name: `Remover produto ${number}` })
}

async function add(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: 'Adicionar produto' }))
}

async function remove(user: UserEvent, number: number) {
  await user.click(screen.getByRole('button', { name: `Remover produto ${number}` }))
}

const INCOMPATIBLE = /não são comparáveis/
const TIE = /Empate/

function expectBlank(number: number) {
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

  it('mostra o custo por kg e destaca o mais barato, sem clicar em botão', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)

    await fill(user, 1, '5,00', '1', 'kg')
    await fill(user, 2, '3,00', '500', 'g')

    expectCost(1, 'R$ 5,00/kg', true)
    expectCost(2, 'R$ 6,00/kg', false)
    // Nenhum botão de calcular: o único que há é o de aumentar a lista.
    expect(screen.getAllByRole('button')).toEqual([addButton()])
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

  it('atualiza o resultado enquanto preço, tamanho e unidade são alterados', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)
    await fill(user, 1, '5,00', '1', 'kg')
    await fill(user, 2, '3,00', '500', 'g')
    const price = product(2).getByLabelText('Preço (R$)')
    const size = product(2).getByLabelText('Tamanho da embalagem')

    await user.clear(price)
    await user.type(price, '2')
    expectCost(1, 'R$ 5,00/kg', false)
    expectCost(2, 'R$ 4,00/kg', true)

    await user.clear(size)
    await user.type(size, '100')
    expectCost(1, 'R$ 5,00/kg', true)
    expectCost(2, 'R$ 20,00/kg', false)

    await user.selectOptions(product(2).getByLabelText('Unidade'), 'kg')
    expectCost(1, 'R$ 5,00/kg', false)
    expectCost(2, 'R$ 0,02/kg', true)
  })

  it.each(['Preço (R$)', 'Tamanho da embalagem'])(
    'tira o resultado quando o campo %s fica vazio ou inválido',
    async (label) => {
      const user = userEvent.setup()
      render(<CompareUnitCostPage />)
      await fill(user, 1, '5,00', '1', 'kg')
      await fill(user, 2, '3,00', '500', 'g')
      const field = product(2).getByLabelText(label)

      await user.clear(field)
      expectNoResult()

      await user.type(field, '2')
      expect(product(2).getByText(/R\$.*\/kg/)).toBeInTheDocument()

      await user.type(field, 'x')
      expectNoResult()
    },
  )

  it('avisa que famílias diferentes não são comparáveis, sem mostrar custos', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)

    await fill(user, 1, '5,00', '1', 'kg')
    await fill(user, 2, '3,00', '1', 'L')

    expect(screen.getByText(INCOMPATIBLE)).toBeInTheDocument()
    expectNoResult()

    await user.selectOptions(product(2).getByLabelText('Unidade'), 'g')

    expect(screen.queryByText(INCOMPATIBLE)).not.toBeInTheDocument()
    expectCost(1, 'R$ 5,00/kg', true)
  })

  it('só avisa da incompatibilidade com todos os campos preenchidos e válidos', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)
    await fill(user, 1, '5,00', '1', 'kg')
    await user.selectOptions(product(2).getByLabelText('Unidade'), 'L')
    const price = product(2).getByLabelText('Preço (R$)')

    await user.type(price, '3,00')
    expect(screen.queryByText(INCOMPATIBLE)).not.toBeInTheDocument()

    await user.type(product(2).getByLabelText('Tamanho da embalagem'), '1')
    expect(screen.getByText(INCOMPATIBLE)).toBeInTheDocument()

    await user.clear(price)
    expect(screen.queryByText(INCOMPATIBLE)).not.toBeInTheDocument()
  })

  it('indica empate e destaca todos os empatados', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)

    await fill(user, 1, '5,00', '500', 'g')
    await fill(user, 2, '10,00', '1', 'kg')

    expectCost(1, 'R$ 10,00/kg', true)
    expectCost(2, 'R$ 10,00/kg', true)
    expect(screen.getByText(TIE)).toBeInTheDocument()

    const price = product(2).getByLabelText('Preço (R$)')
    await user.clear(price)
    await user.type(price, '10,01')

    expectCost(1, 'R$ 10,00/kg', true)
    expectCost(2, 'R$ 10,01/kg', false)
    expect(screen.queryByText(TIE)).not.toBeInTheDocument()
  })

  it('mostra 4 casas quando os custos se confundem com 2', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)

    await fill(user, 1, '10,00', '3', 'kg')
    await fill(user, 2, '3,33', '1', 'kg')

    expectCost(1, 'R$ 3,3333/kg', false)
    expectCost(2, 'R$ 3,3300/kg', true)
    expect(screen.queryByText(TIE)).not.toBeInTheDocument()
  })

  it.each([
    ['Preço (R$)', '', 'Informe o preço.'],
    ['Preço (R$)', '0', 'O preço deve ser maior que zero.'],
    ['Preço (R$)', '-1', 'O preço deve ser maior que zero.'],
    ['Preço (R$)', 'abc', 'O preço deve ser um valor em reais, como 8,50.'],
    ['Preço (R$)', '100000,01', /^O preço deve ser no máximo R\$\s100\.000,00\.$/],
    ['Tamanho da embalagem', '', 'Informe o tamanho da embalagem.'],
    ['Tamanho da embalagem', '0', 'O tamanho da embalagem deve ser maior que zero.'],
    ['Tamanho da embalagem', '-1', 'O tamanho da embalagem deve ser maior que zero.'],
    [
      'Tamanho da embalagem',
      'abc',
      'O tamanho da embalagem deve ser um número com até 3 casas decimais.',
    ],
    ['Tamanho da embalagem', '100000', 'O tamanho da embalagem deve ser no máximo 99999,999.'],
  ])('ao sair do campo %s com "%s", mostra a mensagem nele', async (label, typed, message) => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)
    await fill(user, 1, '5,00', '1', 'kg')
    await fill(user, 2, '3,00', '500', 'g')
    const field = product(2).getByLabelText(label)

    await user.clear(field)
    if (typed) await user.type(field, typed)
    await user.tab()

    expect(field).toHaveAccessibleDescription(message)
    expect(field).toBeInvalid()
    expect(product(1).getByLabelText(label)).toBeValid()
    expectNoResult()
  })

  it('não acusa erro antes de o usuário sair do campo', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)
    const price = product(1).getByLabelText('Preço (R$)')

    await user.type(price, '0')

    expect(price).toBeValid()
    expect(price).not.toHaveAccessibleDescription()
    expect(product(1).getByLabelText('Tamanho da embalagem')).toBeValid()
  })

  it('tira a mensagem quando o campo é corrigido', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)
    const price = product(1).getByLabelText('Preço (R$)')

    await user.type(price, '0')
    await user.tab()
    await user.clear(price)
    await user.type(price, '5,00')

    expect(price).toBeValid()
    expect(price).not.toHaveAccessibleDescription()
  })

  it('recusa tamanho fracionado na unidade "unidade"', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)
    await fill(user, 1, '12,00', '12', 'unidade')
    await fill(user, 2, '12,00', '1,5', 'unidade')
    await user.tab()

    const size = product(2).getByLabelText('Tamanho da embalagem')
    expect(size).toHaveAccessibleDescription(
      'Na unidade "unidade", o tamanho da embalagem deve ser um número inteiro.',
    )
    expectNoResult()

    await user.selectOptions(product(2).getByLabelText('Unidade'), 'kg')

    expect(size).toBeValid()
  })

  it('vai de 2 a 10 produtos', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)

    expect(productCount()).toBe(2)
    expect(removeButton(1)).not.toBeInTheDocument()
    expect(removeButton(2)).not.toBeInTheDocument()

    await add(user)
    expect(productCount()).toBe(3)
    expectBlank(3)
    expect(removeButton(1)).toBeInTheDocument()
    expect(removeButton(3)).toBeInTheDocument()

    for (let count = 3; count < 10; count++) await add(user)
    expect(productCount()).toBe(10)
    expect(addButton()).not.toBeInTheDocument()

    await remove(user, 10)
    expect(productCount()).toBe(9)
    expect(addButton()).toBeInTheDocument()

    for (let count = 9; count > 2; count--) await remove(user, count)
    expect(productCount()).toBe(2)
    expect(removeButton(1)).not.toBeInTheDocument()
  })

  it('só mostra o resultado com todos os produtos da lista válidos', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)
    await fill(user, 1, '5,00', '1', 'kg')
    await fill(user, 2, '3,00', '500', 'g')

    await add(user)
    expectNoResult()

    await fill(user, 3, '4,00', '1', 'kg')
    expectCost(1, 'R$ 5,00/kg', false)
    expectCost(2, 'R$ 6,00/kg', false)
    expectCost(3, 'R$ 4,00/kg', true)

    await add(user)
    expectNoResult()

    await remove(user, 4)
    expectCost(3, 'R$ 4,00/kg', true)
  })

  it('destaca só os empatados quando o empate é parcial', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)
    await add(user)

    await fill(user, 1, '5,00', '500', 'g')
    await fill(user, 2, '12,00', '1', 'kg')
    await fill(user, 3, '10,00', '1', 'kg')

    expectCost(1, 'R$ 10,00/kg', true)
    expectCost(2, 'R$ 12,00/kg', false)
    expectCost(3, 'R$ 10,00/kg', true)
    expect(screen.getByText(TIE)).toBeInTheDocument()
  })

  it('ao remover um produto, os outros mantêm os valores e as mensagens', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)
    await add(user)
    await user.type(product(1).getByLabelText('Preço (R$)'), '0')
    await user.type(product(3).getByLabelText('Nome (opcional)'), 'Terceiro')
    await user.type(product(3).getByLabelText('Preço (R$)'), 'abc')
    await user.tab()

    await remove(user, 1)

    // O antigo 2 nunca foi visitado: não pode herdar o erro do antigo 1.
    expectBlank(1)
    expect(product(1).getByLabelText('Preço (R$)')).toBeValid()
    expect(product(2).getByLabelText('Nome (opcional)')).toHaveValue('Terceiro')
    expect(product(2).getByLabelText('Preço (R$)')).toHaveAccessibleDescription(
      'O preço deve ser um valor em reais, como 8,50.',
    )
  })

  it('o produto adicionado depois de uma remoção nasce sem mensagens', async () => {
    const user = userEvent.setup()
    render(<CompareUnitCostPage />)
    await add(user)
    await user.click(product(3).getByLabelText('Preço (R$)'))
    await user.tab()
    await user.tab()
    expect(product(3).getByLabelText('Preço (R$)')).toBeInvalid()
    expect(product(3).getByLabelText('Tamanho da embalagem')).toBeInvalid()

    await remove(user, 3)
    await add(user)

    expectBlank(3)
    expect(product(3).getByLabelText('Preço (R$)')).toBeValid()
    expect(product(3).getByLabelText('Tamanho da embalagem')).toBeValid()
  })
})
