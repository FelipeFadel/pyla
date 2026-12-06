import { Link } from 'react-router'
import { formatDate, formatDayAndMonth, formatMoney } from '../../../shared/format'
import type { PurchaseSummary } from '../api/purchasesApi'

export default function PurchaseCard({ purchase, to }: { purchase: PurchaseSummary; to: string }) {
  const { day, month } = formatDayAndMonth(purchase.date)

  return (
    <li>
      <Link
        to={to}
        className="flex items-center gap-sm rounded bg-superficie p-sm shadow-card transition-colors hover:bg-superficie-media"
      >
        <span
          aria-hidden="true"
          className="flex shrink-0 flex-col items-center rounded bg-superficie-suave p-xs tabular-nums text-primaria"
        >
          <span className="text-titulo-card font-bold">{day}</span>
          <span className="text-legenda uppercase text-texto-suave">{month}</span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-xxs">
          {purchase.store ? (
            <span className="break-words font-bold text-texto">{purchase.store.name}</span>
          ) : (
            <span className="text-texto-suave">Sem loja informada</span>
          )}
          <span className="text-legenda text-texto-suave">
            {`${formatDate(purchase.date)} · ${purchase.itemsCount} ${purchase.itemsCount === 1 ? 'item' : 'itens'}`}
          </span>
        </span>
        <span className="shrink-0 text-numero font-semibold tabular-nums text-texto">
          {formatMoney(purchase.totalCents)}
        </span>
      </Link>
    </li>
  )
}
