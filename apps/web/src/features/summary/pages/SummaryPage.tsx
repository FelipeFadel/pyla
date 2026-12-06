import { useId } from 'react'
import { formatMoney } from '../../../shared/format'
import type { SummaryLine } from '../api/summaryApi'
import { useSummary } from '../api/useSummary'

const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

// O mês vem como AAAA-MM. Separar o texto, sem Date, evita o fuso mudar o mês.
function formatMonthTitle(month: string) {
  const [year, number] = month.split('-')
  return `${MONTH_NAMES[Number(number) - 1]} de ${year}`
}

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
  const { data: summary, error, loading } = useSummary()
  const isEmpty =
    summary && summary.totalCents === 0 && summary.categories.length === 0 && summary.stores.length === 0

  return (
    <main className="mx-auto flex max-w-formulario flex-col gap-md p-sm pt-xl">
      <h1 className="font-display text-titulo-pagina text-primaria-forte">
        {summary ? `Resumo de ${formatMonthTitle(summary.month)}` : 'Resumo do mês'}
      </h1>

      {loading && (
        <p role="status" className="text-corpo text-texto-suave">
          Carregando…
        </p>
      )}

      {error && (
        <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
          {error.message}
        </p>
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
