import { useState } from 'react'
import { SelectField, TextField } from '../../../shared/form'
import { readPrice } from '../../../shared/validation'
import { formatCost } from '../formatCost'
import { compareUnitCost, type Unit } from '../unitCost'
import { readComparedPackageSize } from '../validation'

const UNIT_OPTIONS: { value: Unit; label: string }[] = [
  { value: 'G', label: 'g' },
  { value: 'KG', label: 'kg' },
  { value: 'ML', label: 'mL' },
  { value: 'L', label: 'L' },
  { value: 'UNIT', label: 'unidade' },
]

interface ProductFields {
  name: string
  price: string
  packageSize: string
  unit: Unit
}

// A mensagem só aparece no campo de onde o usuário já saiu.
function errorsOf(left: boolean | undefined, read: number | string) {
  return left && typeof read === 'string' ? [read] : []
}

const EMPTY_PRODUCT: ProductFields = { name: '', price: '', packageSize: '', unit: 'G' }

export default function CompareUnitCostPage() {
  // Só em memória: sair ou recarregar descarta o que foi digitado.
  const [products, setProducts] = useState([EMPTY_PRODUCT, EMPTY_PRODUCT])

  // Campos de onde o usuário já saiu, pelo id.
  const [leftFields, setLeftFields] = useState<Record<string, boolean>>({})

  const comparison = compareUnitCost(products)
  const result = typeof comparison === 'object' ? comparison : undefined

  function change(index: number, changes: Partial<ProductFields>) {
    setProducts((current) =>
      current.map((product, i) => (i === index ? { ...product, ...changes } : product)),
    )
  }

  function leave(field: string) {
    setLeftFields((current) => ({ ...current, [field]: true }))
  }

  return (
    <main className="mx-auto flex max-w-formulario flex-col gap-md p-sm pt-xl">
      <h1 className="font-display text-titulo-pagina text-primaria-forte">Comparar preços</h1>

      {products.map((product, index) => {
        const id = `product-${index + 1}`
        return (
          <fieldset key={id} className="rounded bg-superficie p-sm shadow-card">
            <legend className="float-left w-full text-titulo-card font-bold text-texto">
              Produto {index + 1}
            </legend>
            <div className="clear-both grid grid-cols-2 gap-sm pt-sm">
              <div className="col-span-2">
                <TextField
                  id={`${id}-name`}
                  label="Nome (opcional)"
                  value={product.name}
                  onChange={(name) => change(index, { name })}
                />
              </div>
              <div className="col-span-2" onBlur={() => leave(`${id}-price`)}>
                <TextField
                  id={`${id}-price`}
                  label="Preço (R$)"
                  inputMode="decimal"
                  value={product.price}
                  onChange={(price) => change(index, { price })}
                  errors={errorsOf(leftFields[`${id}-price`], readPrice(product.price))}
                />
              </div>
              <div className="min-w-0" onBlur={() => leave(`${id}-package-size`)}>
                <TextField
                  id={`${id}-package-size`}
                  label="Tamanho da embalagem"
                  inputMode="decimal"
                  value={product.packageSize}
                  onChange={(packageSize) => change(index, { packageSize })}
                  errors={errorsOf(
                    leftFields[`${id}-package-size`],
                    readComparedPackageSize(product.packageSize, product.unit),
                  )}
                />
              </div>
              <SelectField
                id={`${id}-unit`}
                label="Unidade"
                value={product.unit}
                onChange={(unit) => change(index, { unit: unit as Unit })}
              >
                {UNIT_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </SelectField>
            </div>
            {result && (
              <p className="flex flex-wrap items-center gap-xs pt-sm">
                <span className="text-numero font-semibold tabular-nums">
                  {`${formatCost(result.costsCents[index], result.decimals)}/${result.referenceUnit}`}
                </span>
                {result.cheapestIndexes.includes(index) && (
                  <span className="rounded bg-sucesso-fundo px-xs py-xxs text-legenda font-semibold text-texto">
                    Mais barato
                  </span>
                )}
              </p>
            )}
          </fieldset>
        )
      })}

      {result && result.cheapestIndexes.length > 1 && (
        <p className="rounded bg-sucesso-fundo p-sm text-texto">
          Empate: mais de um produto tem o menor custo.
        </p>
      )}

      {comparison === 'incompatible' && (
        <p className="rounded bg-perigo-fundo p-sm text-texto">
          Estes produtos não são comparáveis. Use só massa (g e kg), só volume (mL e L) ou só
          unidade.
        </p>
      )}
    </main>
  )
}
