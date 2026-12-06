import { useEffect, useState, type FormEvent } from 'react'
import type { Category, ProductSummary, Unit } from '../api/purchasesApi'
import { SelectField, TextField } from '../../../shared/form'
import type { DraftItem } from '../draftItem'
import { readItem, type ItemErrors, type ItemFields } from '../itemForm'
import { UNIT_LABELS } from '../units'
import ProductSuggestions from './ProductSuggestions'

interface ItemFormProps {
  fields: ItemFields
  onChange: (fields: ItemFields) => void
  // Editando um item da lista; sem isso o formulário insere um novo.
  editing: boolean
  onCancelEdit: () => void
  categories?: Category[]
  categoriesLoading: boolean
  categoriesError?: Error
  onRetryCategories: () => void
  onSubmit: (item: Omit<DraftItem, 'id'>) => void
}

export default function ItemForm({
  fields,
  onChange,
  editing,
  onCancelEdit,
  categories = [],
  categoriesLoading,
  categoriesError,
  onRetryCategories,
  onSubmit,
}: ItemFormProps) {
  const [errors, setErrors] = useState<ItemErrors>({})

  // Quem pede para editar está na lista: o foco leva até o formulário.
  useEffect(() => {
    if (editing) document.getElementById('item-name')?.focus()
  }, [editing])

  function change(field: Exclude<keyof ItemFields, 'unit' | 'product'>) {
    return (value: string) => onChange({ ...fields, [field]: value })
  }

  // Outro nome é outro produto: a escolha se desfaz.
  function changeName(name: string) {
    onChange({ ...fields, name, product: undefined })
  }

  function chooseProduct(product: ProductSummary) {
    onChange({ ...fields, name: product.name, product, categoryId: '' })
    // A lista some com a escolha: o foco segue para o próximo campo a preencher.
    document.getElementById('item-quantity')?.focus()
  }

  function errorsOf(field: Exclude<keyof ItemFields, 'product'>) {
    const message = errors[field]
    return message ? [message] : []
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = readItem(fields, categories)
    if ('errors' in result) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    onSubmit(result.item)
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby="item-form-title"
      className="flex flex-col gap-sm rounded bg-superficie p-sm shadow-card"
    >
      <h2 id="item-form-title" className="text-titulo-card font-bold text-texto">
        {editing ? 'Editar item' : 'Adicionar item'}
      </h2>

      <TextField id="item-name" label="Produto" value={fields.name} onChange={changeName} errors={errorsOf('name')} />

      {!fields.product && <ProductSuggestions term={fields.name.trim()} onChoose={chooseProduct} />}

      {fields.product ? (
        <p role="status" className="rounded bg-superficie-suave p-sm text-legenda text-texto-suave">
          Produto já registrado · Categoria: {fields.product.category.name}
        </p>
      ) : categoriesError ? (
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
            errors={errorsOf('categoryId')}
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
          errors={errorsOf('quantity')}
        />
        <TextField
          id="item-package-size"
          label="Tamanho da embalagem"
          inputMode="decimal"
          value={fields.packageSize}
          onChange={change('packageSize')}
          errors={errorsOf('packageSize')}
        />
        <SelectField
          id="item-unit"
          label="Unidade"
          value={fields.unit}
          onChange={(unit) => onChange({ ...fields, unit: unit as Unit })}
        >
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
          errors={errorsOf('fullPrice')}
        />
        <TextField
          id="item-discount"
          label="Desconto (R$, opcional)"
          inputMode="decimal"
          value={fields.discount}
          onChange={change('discount')}
          errors={errorsOf('discount')}
        />
      </div>

      <button
        type="submit"
        className="rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte"
      >
        {editing ? 'Salvar item' : 'Inserir item na lista'}
      </button>
      {editing && (
        <button
          type="button"
          onClick={onCancelEdit}
          className="rounded bg-superficie-media px-sm py-xs font-semibold text-primaria"
        >
          Cancelar edição
        </button>
      )}
    </form>
  )
}
