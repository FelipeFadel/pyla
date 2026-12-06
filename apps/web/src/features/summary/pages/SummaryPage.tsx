import { useId, useState } from 'react'
import { Link } from 'react-router'
import { formatMoney } from '../../../shared/format'
import { ApiError, NetworkError } from '../../../shared/http'
import type { SummaryLine } from '../api/summaryApi'
import { useSummary } from '../api/useSummary'
import { formatMonthTitle, shiftMonth } from '../monthFormat'

const arrowButton =
  'rounded border border-desabilitado px-sm py-xs font-semibold text-texto hover:bg-superficie disabled:cursor-not-allowed disabled:bg-desabilitado disabled:text-texto-suave'

const retryButton =
  'self-start rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte'

const loadFailureMessage = 'Não foi possível carregar o resumo. Tente de novo.'

function LineList({
  title,
  lines,
  cashDiscountCents,
}: {
  title: string
  lines: SummaryLine[]
  cashDiscountCents: number
}) {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-sm rounded bg-superficie p-md shadow-card"
    >
      <h2 id={headingId} className="text-titulo-card font-bold text-texto">
        {title}
      </h2>
      <ul className="flex flex-col gap-xs">
        {lines.map((line) => (
          <li key={line.name ?? ''} className="flex items-baseline justify-between gap-sm">
            {line.name === null ? (
              <span className="text-texto-suave">Sem loja informada</span>
            ) : (
              <span className="break-words text-texto">{line.name}</span>
            )}
            <span className="shrink-0 font-semibold tabular-nums text-texto">
              {formatMoney(line.subtotalCents)}
            </span>
          </li>
        ))}
        {cashDiscountCents !== 0 && (
          <li className="flex items-baseline justify-between gap-sm">
            <span className="text-texto-suave">Desconto de caixa</span>
            <span className="shrink-0 font-semibold tabular-nums text-texto">
              {formatMoney(cashDiscountCents)}
            </span>
          </li>
        )}
      </ul>
    </section>
  )
}

export default function SummaryPage() {
  // Meses para trás a partir do corrente (0 = corrente); só vive neste componente.
  const [offset, setOffset] = useState(0)
  const [currentMonth, setCurrentMonth] = useState<string>()
  const shownMonth = currentMonth ? shiftMonth(currentMonth, offset) : undefined
  const { data: summary, error, loading, refetch } = useSummary(offset === 0 ? undefined : shownMonth)

  // O mês corrente é o que a API devolve quando não se pede mês.
  if (offset === 0 && summary && summary.month !== currentMonth) setCurrentMonth(summary.month)

  const isInvite = error instanceof ApiError && error.status === 403
  const isEmpty =
    summary && summary.totalCents === 0 && summary.categories.length === 0 && summary.stores.length === 0

  return (
    <main className="mx-auto flex max-w-formulario flex-col gap-md p-sm pt-xl">
      <div className="flex items-center justify-between gap-sm">
        <button
          type="button"
          aria-label="Mês anterior"
          disabled={!shownMonth}
          onClick={() => setOffset((n) => n - 1)}
          className={arrowButton}
        >
          ‹
        </button>
        <h1 className="text-center font-display text-titulo-pagina text-primaria-forte">
          {shownMonth ? `Resumo de ${formatMonthTitle(shownMonth)}` : 'Resumo do mês'}
        </h1>
        <button
          type="button"
          aria-label="Próximo mês"
          disabled={offset === 0}
          onClick={() => setOffset((n) => n + 1)}
          className={arrowButton}
        >
          ›
        </button>
      </div>

      {loading && (
        <p role="status" className="text-corpo text-texto-suave">
          Carregando…
        </p>
      )}

      {isInvite && (
        <div className="flex flex-col gap-xs rounded bg-superficie p-md shadow-card">
          <p className="text-corpo text-texto">{error.message}</p>
          <Link to="/assinatura" className="font-semibold text-primaria">
            Assinar o premium
          </Link>
        </div>
      )}

      {error && !isInvite && (
        <>
          <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
            {error instanceof NetworkError ? error.message : loadFailureMessage}
          </p>
          <button type="button" onClick={refetch} className={retryButton}>
            Tentar de novo
          </button>
        </>
      )}

      {isEmpty && (
        <p className="rounded bg-superficie p-md text-center text-corpo text-texto-suave shadow-card">
          Nenhuma compra registrada neste mês.
        </p>
      )}

      {summary && !isEmpty && (
        <>
          <div className="flex flex-col gap-xxs rounded bg-superficie p-md shadow-card">
            <span className="text-legenda uppercase text-texto-suave">Total do mês</span>
            <span
              data-testid="summary-total"
              className="font-display text-titulo-pagina tabular-nums text-primaria-forte"
            >
              {formatMoney(summary.totalCents)}
            </span>
          </div>
          <LineList
            title="Por categoria"
            lines={summary.categories}
            cashDiscountCents={summary.cashDiscountCents}
          />
          <LineList
            title="Por loja"
            lines={summary.stores}
            cashDiscountCents={summary.cashDiscountCents}
          />
        </>
      )}
    </main>
  )
}
