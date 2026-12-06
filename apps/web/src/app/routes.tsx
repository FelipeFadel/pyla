import { createBrowserRouter, type RouteObject } from 'react-router'
import { RequireAdmin } from './RequireAdmin'
import { RequireSession } from './RequireSession'

// Cada rota carrega sob demanda (lazy loading). Só a área interna fica atrás
// da sessão; login e cadastro são abertos.
export const routes: RouteObject[] = [
  {
    path: '/login',
    lazy: async () => ({
      Component: (await import('../features/auth/pages/LoginPage')).default,
    }),
  },
  {
    path: '/cadastro',
    lazy: async () => ({
      Component: (await import('../features/auth/pages/RegisterPage')).default,
    }),
  },
  {
    element: <RequireSession />,
    children: [
      {
        path: '/',
        lazy: async () => ({
          Component: (await import('../features/auth/pages/HomePage')).default,
        }),
      },
      {
        path: '/compras',
        lazy: async () => ({
          Component: (await import('../features/purchases/pages/PurchaseListPage')).default,
        }),
      },
      {
        path: '/compras/nova',
        lazy: async () => ({
          Component: (await import('../features/purchases/pages/NewPurchasePage')).default,
        }),
      },
      {
        path: '/compras/:id',
        lazy: async () => ({
          Component: (await import('../features/purchases/pages/PurchaseDetailPage')).default,
        }),
      },
      {
        path: '/comparar',
        lazy: async () => ({
          Component: (await import('../features/compare/pages/CompareUnitCostPage')).default,
        }),
      },
      {
        path: '/resumo',
        lazy: async () => ({
          Component: (await import('../features/summary/pages/SummaryPage')).default,
        }),
      },
      {
        path: '/assinatura',
        lazy: async () => ({
          Component: (await import('../features/subscription/pages/SubscriptionPage')).default,
        }),
      },
      {
        element: <RequireAdmin />,
        children: [
          {
            path: '/admin/planos',
            lazy: async () => ({
              Component: (await import('../features/plans/pages/PlansAdminPage')).default,
            }),
          },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
