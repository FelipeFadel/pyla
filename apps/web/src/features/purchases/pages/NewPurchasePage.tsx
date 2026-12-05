import { useState } from 'react'
import { useNavigate } from 'react-router'
import { TextField } from '../../../shared/form'
import { formatMoney, todayInSaoPaulo } from '../../../shared/format'
import { useCategories } from '../api/useCategories'
import { useCreatePurchase } from '../api/useCreatePurchase'
import CheckoutForm from '../components/CheckoutForm'
import DraftItemList from '../components/DraftItemList'
import ItemForm from '../components/ItemForm'
import type { DraftItem } from '../draftItem'
import { EMPTY_ITEM_FIELDS, toItemFields, type ItemFields } from '../itemForm'
import { itemValueCents, parseCents } from '../itemValues'

interface Checkout {
  date: string
  paidTotal: string
  paidTotalCents?: number
  itemCount: number
  sumCents: number
}

// O que impede o envio, tudo de uma vez.
function checkPurchase({ date, paidTotal, paidTotalCents, itemCount, sumCents }: Checkout) {
  const errors: { date?: string; paidTotal?: string; items?: string } = {}

  if (!date) errors.date = 'Informe a data da compra.'
  // AAAA-MM-DD se compara como texto.
  else if (date > todayInSaoPaulo()) errors.date = 'A data da compra não pode estar no futuro.'

  if (itemCount === 0) errors.items = 'Insira ao menos um item antes de confirmar.'

  // Total ilegível não pode ser enviado como se estivesse em branco.
  if (paidTotal.trim() && paidTotalCents === undefined) {
    errors.paidTotal = 'O total pago deve ser um valor em reais, como 85,00.'
  } else if (itemCount > 0 && paidTotalCents !== undefined && paidTotalCents > sumCents) {
    errors.paidTotal = `O total pago não pode passar da soma dos itens (${formatMoney(sumCents)}).`
  }

  return errors
}

export default function NewPurchasePage() {
  const categories = useCategories()
  const { create, sending } = useCreatePurchase()
  const navigate = useNavigate()
  const [date, setDate] = useState(() => todayInSaoPaulo())
  const [storeName, setStoreName] = useState('')
  const [items, setItems] = useState<DraftItem[]>([])
  const [paidTotal, setPaidTotal] = useState('')
  const [confirmedWhileEditing, setConfirmedWhileEditing] = useState(false)
  // As mensagens só aparecem depois da primeira tentativa de confirmar.
  const [tried, setTried] = useState(false)
  // O item novo e o item em edição ficam separados: editar não apaga o que estava sendo digitado.
  const [newFields, setNewFields] = useState(EMPTY_ITEM_FIELDS)
  const [editing, setEditing] = useState<{ id: number; fields: ItemFields }>()

  const sumCents = items.reduce((total, item) => total + itemValueCents(item), 0)
  // Sem total quando o campo está em branco ou ilegível.
  const paidTotalCents = parseCents(paidTotal)
  const problems = checkPurchase({
    date,
    paidTotal,
    paidTotalCents,
    itemCount: items.length,
    sumCents,
  })
  const errors = tried ? problems : {}

  function stopEditing() {
    setEditing(undefined)
    setConfirmedWhileEditing(false)
  }

  async function confirmPurchase() {
    setTried(true)
    // Enviar agora levaria a versão antiga do item e perderia o que está sendo digitado.
    if (editing) {
      setConfirmedWhileEditing(true)
      return
    }
    if (Object.keys(problems).length > 0) return
    const purchase = await create({ date, storeName, paidTotalCents, items })
    if (purchase) {
      navigate(`/compras/${purchase.id}`, { replace: true, state: { created: true } })
    }
  }

  function submitItem(item: Omit<DraftItem, 'id'>) {
    if (editing) {
      setItems((current) =>
        current.map((other) => (other.id === editing.id ? { ...item, id: editing.id } : other)),
      )
      stopEditing()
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
    if (editing?.id === id) stopEditing()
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
          errors={errors.date ? [errors.date] : []}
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
        sumCents={sumCents}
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
        onCancelEdit={stopEditing}
        categories={categories.data}
        categoriesLoading={categories.loading}
        categoriesError={categories.error}
        onRetryCategories={categories.refetch}
        onSubmit={submitItem}
      />

      <CheckoutForm
        sumCents={sumCents}
        paidTotal={paidTotal}
        paidTotalCents={paidTotalCents}
        paidTotalError={errors.paidTotal}
        onPaidTotalChange={setPaidTotal}
        blockedReason={
          confirmedWhileEditing
            ? 'Salve ou cancele a edição do item antes de confirmar.'
            : errors.items
        }
        sending={sending}
        onConfirm={confirmPurchase}
      />
    </main>
  )
}
