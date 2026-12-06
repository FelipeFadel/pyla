import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SelectField, TextField } from '.'

const noop = () => {}

describe('campos de formulário', () => {
  it('liga a mensagem de erro ao campo de texto e à seleção', () => {
    render(
      <>
        <TextField id="nome" label="Nome" value="" onChange={noop} errors={['Informe o nome.']} />
        <SelectField
          id="categoria"
          label="Categoria"
          value=""
          onChange={noop}
          errors={['Escolha uma categoria.']}
        >
          <option value="">Nenhuma</option>
        </SelectField>
      </>,
    )

    const input = screen.getByRole('textbox', { name: 'Nome' })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Informe o nome.')
    const select = screen.getByRole('combobox', { name: 'Categoria' })
    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAccessibleDescription('Escolha uma categoria.')
  })

  it('sem erro, não marca o campo como inválido nem o descreve', () => {
    render(<TextField id="nome" label="Nome" value="" onChange={noop} />)

    const input = screen.getByRole('textbox', { name: 'Nome' })
    expect(input).toHaveAttribute('aria-invalid', 'false')
    expect(input).not.toHaveAttribute('aria-describedby')
  })
})
