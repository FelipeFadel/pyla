import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { logout } from '../features/auth/api/authApi'
import { ApiError } from '../shared/http'
import { ArrowBackIcon, LogoutIcon } from '../shared/ui/icons'

// Barra fixa no topo de toda tela da área interna: leva à Home e encerra a sessão.
export function AppHeader() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState<string>()

  async function handleLogout() {
    setLeaving(true)
    setError(undefined)
    try {
      await logout()
    } catch (e) {
      // 401: a sessão já não existe, o objetivo do logout está cumprido.
      if (!(e instanceof ApiError && e.status === 401)) {
        setError(e instanceof Error ? e.message : 'Algo deu errado. Tente novamente.')
        setLeaving(false)
        return
      }
    }
    await navigate('/login', { replace: true })
  }

  return (
    <header className="border-b border-superficie-media bg-superficie">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-sm p-sm">
        <div className="flex flex-wrap items-center gap-md">
          <Link to="/" className="flex items-center gap-xs">
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded bg-primaria font-display text-titulo-card text-superficie"
            >
              P
            </span>
            <span className="font-display text-titulo-card text-primaria-forte">pyla</span>
          </Link>
          {pathname !== '/' && (
            <Link
              to="/"
              className="inline-flex items-center gap-xs font-semibold text-primaria hover:underline"
            >
              <ArrowBackIcon />
              Voltar para a Home
            </Link>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={leaving}
          className="inline-flex min-h-11 items-center gap-xs rounded border border-perigo px-sm py-xs font-semibold text-perigo transition-colors hover:bg-perigo-fundo disabled:cursor-not-allowed disabled:border-desabilitado disabled:text-texto-suave"
        >
          <LogoutIcon />
          Sair
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className="mx-auto mb-sm max-w-2xl rounded bg-perigo-fundo p-sm text-perigo"
        >
          {error}
        </p>
      )}
    </header>
  )
}
