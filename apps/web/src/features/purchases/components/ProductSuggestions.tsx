import type { ProductSummary } from '../api/purchasesApi'
import { useProductSearch } from '../api/useProductSearch'

interface ProductSuggestionsProps {
  term: string
  onChoose: (product: ProductSummary) => void
}

// Se a busca falhar não mostra nada: o produto novo segue pela categoria.
export default function ProductSuggestions({ term, onChoose }: ProductSuggestionsProps) {
  const { data } = useProductSearch(term)
  if (!data?.length) return null

  return (
    <div className="flex flex-col gap-xxs rounded bg-superficie-suave p-xs">
      <p id="product-suggestions-label" className="text-legenda font-semibold text-texto-suave">
        Produtos já registrados
      </p>
      <ul aria-labelledby="product-suggestions-label" className="flex flex-col gap-xxs">
        {data.map((product) => (
          <li key={product.id}>
            <button
              type="button"
              onClick={() => onChoose(product)}
              className="flex w-full flex-wrap items-baseline gap-xs rounded bg-superficie p-xs text-left transition-colors hover:bg-superficie-media"
            >
              <span className="break-words font-semibold text-texto">{product.name}</span>{' '}
              <span className="text-legenda text-texto-suave">{product.category.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
