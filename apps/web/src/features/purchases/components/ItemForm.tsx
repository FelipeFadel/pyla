import { useState, type FormEvent } from 'react'
import type { Category, Unit } from '../api/purchasesApi'
import { SelectField, TextField } from '../../../shared/form'
import type { DraftItem } from '../draftItem'
import { parseCents, parseMillis } from '../itemValues'
import { UNIT_LABELS } from '../units'

const EMPTY = {
  name: '',
  categoryId: '',
  quantity: '',
  packageSize: '',
  unit: 'KG' as Unit,
  fullPrice: '',
  discount: '',
}

interface ItemFormProps {
  categories?: Category[]
  categoriesLoading: boolean
  categoriesError?: Error
  onRetryCategories: () => void
  onInsert: (item: DraftItem) => void
}

export default function ItemForm({
  categories = [],
  categoriesLoading,
  categoriesError,
  onRetryCategories,
  onInsert,
}: ItemFormProps) {
  const [fields, setFields] = useState(EMPTY)

  function change(field: keyof typeof EMPTY) {
    return (value: string) => setFields((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // TODO #44: a tarefa 4 barra o item inválido; até lá o que não é número vale 0.
    onInsert({
      name: fields.name.trim(),
      categoryId: fields.categoryId,
      categoryName: categories.find((c) => c.id === fields.categoryId)?.name ?? '',
      quantityMillis: parseMillis(fields.quantity) ?? 0,
      packageSizeMillis: parseMillis(fields.packageSize) ?? 0,
      unit: fields.unit,
      fullPriceCents: parseCents(fields.fullPrice) ?? 0,
      discountCents: parseCents(fields.discount) ?? 0,
    })
    setFields(EMPTY)
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby="item-form-title"
      className="flex flex-col gap-sm rounded bg-superficie p-sm shadow-card"
    >
      <h2 id="item-form-title" className="text-titulo-card font-bold text-texto">
        Adicionar item
      </h2>

      <TextField id="item-name" label="Produto" value={fields.name} onChange={change('name')} />

      {categoriesError ? (
        <div className="flex flex-col gap-xs">
          <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
            {categoriesError.message}
          </p>
          <button
            type="button"
            onClick={onRetryCategories}
            className="rounded bg-superficie-media px-sm py-xs font-semibold text-primaria"
          >
            Tentar de novo
          </button>
        </div>
      ) : (
        <>
          <SelectField
            id="item-category"
            label="Categoria"
            value={fields.categoryId}
            onChange={change('categoryId')}
          >
            <option value="">Escolha uma categoria</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </SelectField>
          {categoriesLoading && (
            <p role="status" className="text-legenda text-texto-suave">
              Carregando categorias…
            </p>
          )}
        </>
      )}

      <div className="grid grid-cols-2 gap-sm">
        <TextField
          id="item-quantity"
          label="Quantidade"
          inputMode="decimal"
          value={fields.quantity}
          onChange={change('quantity')}
        />
        <TextField
          id="item-package-size"
          label="Tamanho da embalagem"
          inputMode="decimal"
          value={fields.packageSize}
          onChange={change('packageSize')}
        />
        <SelectField id="item-unit" label="Unidade" value={fields.unit} onChange={change('unit')}>
          {Object.entries(UNIT_LABELS).map(([unit, label]) => (
            <option key={unit} value={unit}>
              {label}
            </option>
          ))}
        </SelectField>
        <TextField
          id="item-full-price"
          label="Preço cheio (R$)"
          inputMode="decimal"
          value={fields.fullPrice}
          onChange={change('fullPrice')}
        />
        <TextField
          id="item-discount"
          label="Desconto (R$, opcional)"
          inputMode="decimal"
          value={fields.discount}
          onChange={change('discount')}
        />
      </div>

      <button
        type="submit"
        className="rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte"
      >
        Inserir item na lista
      </button>
    </form>
  )
}
