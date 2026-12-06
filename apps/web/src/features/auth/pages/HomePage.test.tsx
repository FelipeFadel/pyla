import { render, screen } from '@testing-library/react'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { Session } from '../api/authApi'
import HomePage from './HomePage'

function renderHome(session: Session) {
  const router = createMemoryRouter(
    [
      {
        element: <Outlet context={session} />,
        children: [{ path: '/', element: <HomePage /> }],
      },
    ],
    { initialEntries: ['/'] },
  )
  return render(<RouterProvider router={router} />)
}

describe('HomePage', () => {
  it('tem o título Home', () => {
    renderHome({ id: 'u1', email: 'a@b.com', role: 'CUSTOMER' })

    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument()
  })

  it('mostra quem está logado', () => {
    renderHome({ id: 'u1', email: 'a@b.com', role: 'CUSTOMER' })

    expect(screen.getByText('a@b.com')).toBeInTheDocument()
  })

  it.each([
    ['Minhas compras', '/compras', 'Veja e edite suas compras'],
    ['Resumo do mês', '/resumo', 'Acompanhe seus gastos'],
    ['Comparar preços', '/comparar', 'Calculadora de custo por unidade'],
    ['Assinar o premium', '/assinatura', 'Desbloqueie o histórico completo'],
  ])('o card %s leva a %s e explica o que é', (nome, href, apoio) => {
    renderHome({ id: 'u1', email: 'a@b.com', role: 'CUSTOMER' })

    const link = screen.getByRole('link', { name: new RegExp(nome) })
    expect(link).toHaveAttribute('href', href)
    expect(link).toHaveTextContent(apoio)
  })

  it('mostra o link Gerenciar planos para o administrador', () => {
    renderHome({ id: 'u1', email: 'a@b.com', role: 'ADMIN' })

    expect(screen.getByRole('link', { name: /Gerenciar planos/ })).toHaveAttribute(
      'href',
      '/admin/planos',
    )
  })

  it('não mostra o link Gerenciar planos para o usuário comum', () => {
    renderHome({ id: 'u1', email: 'a@b.com', role: 'CUSTOMER' })

    expect(screen.queryByRole('link', { name: /Gerenciar planos/ })).not.toBeInTheDocument()
  })
})
