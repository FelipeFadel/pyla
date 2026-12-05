import { Link, useLocation, useParams } from 'react-router'
import { formatDate, formatMoney } from '../../../shared/format'
import { ApiError } from '../../../shared/http'
import type { PurchaseDetail, PurchaseItem } from '../api/purchasesApi'
import { usePurchase } from '../api/usePurchase'
import { decimal, UNIT_LABELS } from '../units'

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-sm">
      <dt className="text-texto-suave">{label}</dt>
      <dd className="text-right tabular-nums">{value}</dd>
    </div>
  )
}

function ItemCard({ item }: { item: PurchaseItem }) {
  return (
    <li className="flex flex-col gap-xs rounded bg-superficie p-sm shadow-card">
      <div className="flex flex-col gap-xxs">
        <h2 className="break-words text-titulo-card font-bold text-texto">{item.product.name}</h2>
        <p className="text-legenda text-texto-suave">{item.product.category.name}</p>
      </div>
      <dl className="flex flex-col gap-xxs text-corpo">
        <Field label="Quantidade" value={decimal.format(item.quantity)} />
        <Field
          label="Tamanho"
          value={`${decimal.format(item.packageSize)} ${UNIT_LABELS[item.unit]}`}
        />
        <Field label="Preço cheio" value={formatMoney(item.fullPriceCents)} />
        <Field label="Desconto" value={formatMoney(item.discountCents)} />
        <Field label="Valor" value={formatMoney(item.valueCents)} />
      </dl>
    </li>
  )
}

function Purchase({ purchase }: { purchase: PurchaseDetail }) {
  return (
    <>
      <p className="flex flex-col gap-xxs">
        {purchase.store ? (
          <span className="break-words text-titulo-card font-bold">{purchase.store.name}</span>
        ) : (
          <span className="text-texto-suave">Sem loja informada</span>
        )}
        <span className="text-legenda text-texto-suave">{formatDate(purchase.date)}</span>
      </p>

      <ul className="flex flex-col gap-xs">
        {purchase.items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </ul>

      <dl className="flex flex-col gap-xs rounded bg-superficie p-sm text-corpo shadow-card">
        <Field label="Soma dos itens" value={formatMoney(purchase.itemsTotalCents)} />
        <Field label="Desconto de caixa" value={formatMoney(purchase.cashDiscountCents)} />
        <div className="flex items-baseline justify-between gap-sm">
          <dt className="font-bold">Total</dt>
          <dd className="text-numero font-semibold tabular-nums">
            {formatMoney(purchase.totalCents)}
          </dd>
        </div>
      </dl>
    </>
  )
}

export default function PurchaseDetailPage() {
  const { id = '' } = useParams()
  // Marcado por quem acabou de registrar a compra.
  const created = useLocation().state?.created === true
  const { data: purchase, error, loading, refetch } = usePurchase(id)

  // Inexistente, de outro usuário (404) ou id inválido (400): para a pessoa é o mesmo.
  const notFound = error instanceof ApiError && (error.status === 404 || error.status === 400)

  return (
    <main className="mx-auto flex max-w-formulario flex-col gap-md p-sm pt-xl">
      <h1 className="font-display text-titulo-pagina text-primaria-forte">
        {notFound ? 'Compra não encontrada' : 'Detalhe da compra'}
      </h1>

      {created && (
        <p role="status" className="rounded bg-sucesso-fundo p-sm text-texto">
          Compra registrada com sucesso.
        </p>
      )}

      {loading && (
        <p role="status" className="text-corpo text-texto-suave">
          Carregando…
        </p>
      )}

      {notFound && (
        <Link to="/compras" className="font-semibold text-primaria">
          Voltar para Minhas compras
        </Link>
      )}

      {error && !notFound && (
        <>
          <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
            {error.message}
          </p>
          <button
            type="button"
            onClick={refetch}
            className="rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte"
          >
            Tentar de novo
          </button>
        </>
      )}

      {purchase && <Purchase purchase={purchase} />}
    </main>
  )
}
