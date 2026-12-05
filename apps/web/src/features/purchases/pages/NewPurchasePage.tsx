import { useState } from 'react'
import { TextField } from '../../../shared/form'
import { todayInSaoPaulo } from '../../../shared/format'
import { useCategories } from '../api/useCategories'
import DraftItemList from '../components/DraftItemList'
import ItemForm from '../components/ItemForm'
import type { DraftItem } from '../draftItem'

export default function NewPurchasePage() {
  const categories = useCategories()
  const [date, setDate] = useState(() => todayInSaoPaulo())
  const [storeName, setStoreName] = useState('')
  const [items, setItems] = useState<DraftItem[]>([])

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

      <DraftItemList items={items} />

      <ItemForm
        categories={categories.data}
        categoriesLoading={categories.loading}
        categoriesError={categories.error}
        onRetryCategories={categories.refetch}
        onInsert={(item) => setItems((current) => [...current, item])}
      />
    </main>
  )
}
