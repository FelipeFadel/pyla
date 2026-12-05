import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router'
import { TextField } from '../../../shared/form'
import { formatMoney, todayInSaoPaulo } from '../../../shared/format'
import { useCategories } from '../api/useCategories'
import { useCreatePurchase } from '../api/useCreatePurchase'
import CheckoutForm from '../components/CheckoutForm'
import DraftItemList from '../components/DraftItemList'
import ItemForm from '../components/ItemForm'
import ResumePrompt from '../components/ResumePrompt'
import type { DraftItem } from '../draftItem'
import { EMPTY_ITEM_FIELDS, toItemFields, type ItemFields } from '../itemForm'
import { itemValueCents, parseCents } from '../itemValues'
import { placeFailure, type SendFailure, type SentForm } from './placeFailure'
import {
  discardPurchaseCopy,
  loadPurchaseCopy,
  removePurchaseCopy,
  savePurchaseCopy,
} from './purchaseCopy'

// Limite da API (#3).
const ITEMS_MAX = 100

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
  // A sessão vem do RequireSession pelo Outlet context; só o id interessa aqui.
  const { id: userId } = useOutletContext<{ id: string }>()
  // O formulário como foi aberto, em branco ou retomado: sem alteração, nada é gravado.
  const [opened, setOpened] = useState<SentForm>(() => ({
    date: todayInSaoPaulo(),
    storeName: '',
    items: [],
    paidTotal: '',
  }))
  const [form, setForm] = useState(opened)
  const { date, storeName, items, paidTotal } = form
  // A cópia guardada que ainda espera a pessoa decidir.
  const [kept, setKept] = useState(() => loadPurchaseCopy(userId))
  // A última cópia que este formulário gravou ou retomou.
  const copyRef = useRef<string>(undefined)
  const [confirmedWhileEditing, setConfirmedWhileEditing] = useState(false)
  const [insertedWhenFull, setInsertedWhenFull] = useState(false)
  // As mensagens só aparecem depois da primeira tentativa de confirmar.
  const [tried, setTried] = useState(false)
  const [failure, setFailure] = useState<SendFailure>()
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
  const refusal = placeFailure(failure, { date, storeName, paidTotal, items })
  const dateError = errors.date ?? refusal.date

  useEffect(() => {
    // Gravar sem alteração renovaria o prazo da cópia.
    if (form === opened) return
    copyRef.current = savePurchaseCopy(userId, form) ?? copyRef.current
  }, [userId, form, opened])

  function resumeCopy() {
    // Lida de novo: um envio pendente pode ter gravado a compra e apagado a cópia.
    const copy = loadPurchaseCopy(userId)
    if (copy) {
      copyRef.current = copy.raw
      setOpened(copy.form)
      setForm(copy.form)
    }
    setKept(undefined)
  }

  function discardCopy() {
    removePurchaseCopy(userId)
    setKept(undefined)
  }

  function change(part: Partial<SentForm>) {
    setForm((current) => ({ ...current, ...part }))
  }

  function changeItems(update: (items: DraftItem[]) => DraftItem[]) {
    setForm((current) => ({ ...current, items: update(current.items) }))
  }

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
    setFailure(undefined)
    try {
      const purchase = await create({ date, storeName, paidTotalCents, items }, () =>
        discardPurchaseCopy(userId, copyRef.current),
      )
      if (purchase) {
        navigate(`/compras/${purchase.id}`, { replace: true, state: { created: true } })
      }
    } catch (error) {
      // Nada é limpo: o formulário fica como está, com o aviso.
      setFailure({ error, sent: { date, storeName, paidTotal, items } })
    }
  }

  function submitItem(item: Omit<DraftItem, 'id'>) {
    if (editing) {
      changeItems((current) =>
        current.map((other) => (other.id === editing.id ? { ...item, id: editing.id } : other)),
      )
      stopEditing()
      return
    }
    if (items.length >= ITEMS_MAX) {
      setInsertedWhenFull(true)
      return
    }
    changeItems((current) => [
      ...current,
      { ...item, id: Math.max(0, ...current.map((other) => other.id)) + 1 },
    ])
    setNewFields(EMPTY_ITEM_FIELDS)
  }

  function removeItem({ id }: DraftItem) {
    changeItems((current) => current.filter((item) => item.id !== id))
    if (editing?.id === id) stopEditing()
  }

  const title = (
    <h1 className="font-display text-titulo-pagina text-primaria-forte">Registrar compra</h1>
  )

  // Sem o formulário na tela, nada sobrescreve a cópia antes da resposta.
  if (kept) {
    return (
      <main className="mx-auto flex max-w-formulario flex-col gap-md p-sm pt-xl">
        {title}
        <ResumePrompt onResume={resumeCopy} onDiscard={discardCopy} />
      </main>
    )
  }

  return (
    <main className="mx-auto flex max-w-formulario flex-col gap-md p-sm pt-xl">
      {title}

      {refusal.uncertain && (
        <div role="alert" className="flex flex-col gap-xs rounded bg-perigo-fundo p-sm text-perigo">
          <p>A compra pode ou não ter sido salva. Confira a lista de compras antes de reenviar.</p>
          <Link to="/compras" className="font-semibold underline">
            Ver minhas compras
          </Link>
        </div>
      )}
      {refusal.top && (
        <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
          {refusal.top}
        </p>
      )}

      <div className="flex flex-col gap-sm rounded bg-superficie p-sm shadow-card">
        <TextField
          id="purchase-date"
          label="Data da compra"
          type="date"
          value={date}
          onChange={(date) => change({ date })}
          errors={dateError ? [dateError] : []}
        />
        <TextField
          id="purchase-store"
          label="Loja (opcional)"
          value={storeName}
          onChange={(storeName) => change({ storeName })}
          errors={refusal.storeName ? [refusal.storeName] : []}
        />
      </div>

      <DraftItemList
        items={items}
        sumCents={sumCents}
        errors={refusal.items}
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
      {insertedWhenFull && !editing && items.length >= ITEMS_MAX && (
        <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
          A compra aceita no máximo {ITEMS_MAX} itens.
        </p>
      )}

      <CheckoutForm
        sumCents={sumCents}
        paidTotal={paidTotal}
        paidTotalCents={paidTotalCents}
        paidTotalError={errors.paidTotal ?? refusal.paidTotal}
        onPaidTotalChange={(paidTotal) => change({ paidTotal })}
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
