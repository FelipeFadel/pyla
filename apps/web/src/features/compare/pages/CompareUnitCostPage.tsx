import { useState } from 'react'
import { SelectField, TextField } from '../../../shared/form'
import { formatMoney } from '../../../shared/format'
import { compareUnitCost, type Unit } from '../unitCost'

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

const EMPTY_PRODUCT: ProductFields = { name: '', price: '', packageSize: '', unit: 'G' }

export default function CompareUnitCostPage() {
  // Só em memória: sair ou recarregar descarta o que foi digitado.
  const [products, setProducts] = useState([EMPTY_PRODUCT, EMPTY_PRODUCT])

  const comparison = compareUnitCost(products)

  function change(index: number, changes: Partial<ProductFields>) {
    setProducts((current) =>
      current.map((product, i) => (i === index ? { ...product, ...changes } : product)),
    )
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
              <div className="col-span-2">
                <TextField
                  id={`${id}-price`}
                  label="Preço (R$)"
                  inputMode="decimal"
                  value={product.price}
                  onChange={(price) => change(index, { price })}
                />
              </div>
              <TextField
                id={`${id}-package-size`}
                label="Tamanho da embalagem"
                inputMode="decimal"
                value={product.packageSize}
                onChange={(packageSize) => change(index, { packageSize })}
              />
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
            {comparison && (
              <p className="flex flex-wrap items-center gap-xs pt-sm">
                <span className="text-numero font-semibold tabular-nums">
                  {`${formatMoney(comparison.costsCents[index])}/${comparison.referenceUnit}`}
                </span>
                {index === comparison.cheapestIndex && (
                  <span className="rounded bg-sucesso-fundo px-xs py-xxs text-legenda font-semibold text-texto">
                    Mais barato
                  </span>
                )}
              </p>
            )}
          </fieldset>
        )
      })}
    </main>
  )
}
