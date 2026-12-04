import { render } from '@testing-library/react'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router'
import SubscriptionPage from './SubscriptionPage'
import { ACCOUNT_EMAIL } from './stubSubscriptionFetch'

// Em produção o RequireSession entrega a sessão da conta pelo Outlet context.
export function renderSubscriptionPage() {
  return render(
    <MemoryRouter>
      <Routes>
        <Route element={<Outlet context={{ email: ACCOUNT_EMAIL }} />}>
          <Route index element={<SubscriptionPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}
