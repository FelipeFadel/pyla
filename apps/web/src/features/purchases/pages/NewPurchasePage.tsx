import { useState } from 'react'
import { TextField } from '../../../shared/form'
import { todayInSaoPaulo } from '../../../shared/format'
import { useCategories } from '../api/useCategories'
import DraftItemList from '../components/DraftItemList'
import ItemForm from '../components/ItemForm'
import type { DraftItem } from '../draftItem'
import { EMPTY_ITEM_FIELDS, toItemFields, type ItemFields } from '../itemForm'

export default function NewPurchasePage() {
  const categories = useCategories()
  const [date, setDate] = useState(() => todayInSaoPaulo())
  const [storeName, setStoreName] = useState('')
  const [items, setItems] = useState<DraftItem[]>([])
  // O item novo e o item em edição ficam separados: editar não apaga o que estava sendo digitado.
  const [newFields, setNewFields] = useState(EMPTY_ITEM_FIELDS)
  const [editing, setEditing] = useState<{ id: number; fields: ItemFields }>()

  function submitItem(item: Omit<DraftItem, 'id'>) {
    if (editing) {
      setItems((current) =>
        current.map((other) => (other.id === editing.id ? { ...item, id: editing.id } : other)),
      )
      setEditing(undefined)
      return
    }
    setItems((current) => [
      ...current,
      { ...item, id: Math.max(0, ...current.map((other) => other.id)) + 1 },
    ])
    setNewFields(EMPTY_ITEM_FIELDS)
  }

  function removeItem({ id }: DraftItem) {
    setItems((current) => current.filter((item) => item.id !== id))
    if (editing?.id === id) setEditing(undefined)
  }

  return (
    <main className="mx-auto flex max-w-formulario flex-col gap-md p-sm pt-xl">
      <h1 className="font-display text-titulo-pagina text-primaria-forte">Registrar compra</h1>

      <div className="flex flex-col gap-sm rounded bg-superficie p-sm shadow-card">
        <TextField
          id="purchase-date"
          label="Data da compra"
          type="date"
          value={date}
          onChange={setDate}
        />
        <TextField
          id="purchase-store"
          label="Loja (opcional)"
          value={storeName}
          onChange={setStoreName}
        />
      </div>

      <DraftItemList
        items={items}
        onEdit={(item) => setEditing({ id: item.id, fields: toItemFields(item) })}
        onRemove={removeItem}
      />

      <ItemForm
        // Trocar de item recomeça o formulário, sem as mensagens do anterior.
        key={editing?.id ?? 'new'}
        fields={editing?.fields ?? newFields}
        onChange={(fields) =>
          editing ? setEditing({ id: editing.id, fields }) : setNewFields(fields)
        }
        editing={editing !== undefined}
        onCancelEdit={() => setEditing(undefined)}
        categories={categories.data}
        categoriesLoading={categories.loading}
        categoriesError={categories.error}
        onRetryCategories={categories.refetch}
        onSubmit={submitItem}
      />
    </main>
  )
}
