import { formatMoney } from '../../../shared/format'
import type { DraftItem } from '../draftItem'
import { itemValueCents } from '../itemValues'
import { decimal, UNIT_LABELS } from '../units'

interface DraftItemListProps {
  items: DraftItem[]
  sumCents: number
  // Mensagem de cada item que a API recusou.
  errors: Map<DraftItem, string>
  onEdit: (item: DraftItem) => void
  onRemove: (item: DraftItem) => void
}

export default function DraftItemList({
  items,
  sumCents,
  errors,
  onEdit,
  onRemove,
}: DraftItemListProps) {
  return (
    <section className="flex flex-col gap-xs">
      <h2 className="text-titulo-card font-bold text-texto">Itens lançados</h2>

      {items.length === 0 ? (
        <p className="text-corpo text-texto-suave">Nenhum item na lista.</p>
      ) : (
        <ul aria-label="Itens da compra" className="flex flex-col gap-xs">
          {items.map((item) => (
            <li
              key={item.id}
              aria-describedby={errors.has(item) ? `item-${item.id}-erro` : undefined}
              className="flex flex-col gap-xs rounded bg-superficie p-sm shadow-card"
            >
              <div className="flex flex-col gap-xxs">
                <h3 className="break-words font-bold text-texto">{item.name}</h3>
                <p className="text-legenda text-texto-suave">{item.categoryName}</p>
                <p className="text-legenda text-texto-suave tabular-nums">
                  {`${decimal.format(item.quantityMillis / 1000)} × ${decimal.format(item.packageSizeMillis / 1000)} ${UNIT_LABELS[item.unit]} · preço cheio ${formatMoney(item.fullPriceCents)} · desconto ${formatMoney(item.discountCents)}`}
                </p>
              </div>
              {errors.has(item) && (
                <p
                  id={`item-${item.id}-erro`}
                  role="alert"
                  className="rounded bg-perigo-fundo p-xs text-legenda text-perigo"
                >
                  {errors.get(item)}
                </p>
              )}
              <div role="group" aria-label="Subtotal" className="flex justify-between gap-sm">
                <span className="text-texto-suave">Subtotal</span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(itemValueCents(item))}
                </span>
              </div>
              <div className="flex justify-end gap-xs">
                <button
                  type="button"
                  aria-label={`Editar ${item.name}`}
                  onClick={() => onEdit(item)}
                  className="rounded bg-superficie-media px-sm py-xs font-semibold text-primaria"
                >
                  Editar
                </button>
                <button
                  type="button"
                  aria-label={`Remover ${item.name}`}
                  onClick={() => onRemove(item)}
                  className="rounded bg-perigo px-sm py-xs font-semibold text-superficie hover:bg-perigo-forte focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco"
                >
                  Remover
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div
        role="group"
        aria-label="Soma dos itens"
        className="flex items-baseline justify-between gap-sm rounded bg-superficie p-sm shadow-card"
      >
        <span className="font-bold">Soma dos itens</span>
        <span className="text-numero font-semibold tabular-nums">{formatMoney(sumCents)}</span>
      </div>
    </section>
  )
}
