import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppHeader } from './AppHeader'

function renderHeader(path: string) {
  const router = createMemoryRouter([{ path: '*', element: <AppHeader /> }], {
    initialEntries: [path],
  })
  return render(<RouterProvider router={router} />)
}

describe('AppHeader', () => {
  it('a marca leva à Home', () => {
    renderHeader('/compras')

    expect(screen.getByRole('link', { name: 'pyla' })).toHaveAttribute('href', '/')
  })

  it('mostra o botão Sair', () => {
    renderHeader('/compras')

    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument()
  })

  it.each(['/compras', '/compras/nova', '/compras/abc', '/resumo', '/comparar', '/assinatura'])(
    'em %s oferece o caminho de volta à Home',
    (path) => {
      renderHeader(path)

      expect(screen.getByRole('link', { name: 'Voltar para a Home' })).toHaveAttribute('href', '/')
    },
  )

  it('na própria Home não repete o caminho de volta', () => {
    renderHeader('/')

    expect(screen.queryByRole('link', { name: 'Voltar para a Home' })).not.toBeInTheDocument()
  })
})
