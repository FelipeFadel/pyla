import { Link } from 'react-router'
import { usePurchases } from '../api/usePurchases'
import PurchaseCard from '../components/PurchaseCard'

const button =
  'rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte'

export default function PurchaseListPage() {
  const { data: purchases, error, loading, refetch } = usePurchases()

  return (
    <main className="mx-auto flex max-w-formulario flex-col gap-md p-sm pt-xl">
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h1 className="font-display text-titulo-pagina text-primaria-forte">Minhas compras</h1>
        <Link to="/compras/nova" className={button}>
          <span aria-hidden="true">+ </span>
          Nova compra
        </Link>
      </div>

      {loading && (
        <p role="status" className="text-corpo text-texto-suave">
          Carregando…
        </p>
      )}

      {error && (
        <>
          <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
            {error.message}
          </p>
          <button type="button" onClick={refetch} className={button}>
            Tentar de novo
          </button>
        </>
      )}

      {purchases && purchases.length === 0 && (
        <div className="flex flex-col items-center gap-sm rounded bg-superficie p-md text-center shadow-card">
          <p className="text-corpo text-texto-suave">Você ainda não registrou nenhuma compra.</p>
          <Link to="/compras/nova" className="font-semibold text-primaria">
            Registrar a primeira compra
          </Link>
        </div>
      )}

      {purchases && purchases.length > 0 && (
        <ul className="flex flex-col gap-xs">
          {purchases.map((purchase) => (
            <PurchaseCard key={purchase.id} purchase={purchase} to={`/compras/${purchase.id}`} />
          ))}
        </ul>
      )}
    </main>
  )
}
