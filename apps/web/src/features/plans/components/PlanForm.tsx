import { useEffect, useRef, useState, type FormEvent } from 'react'
import { TextField } from '../../../shared/form'
import { ApiError, NetworkError } from '../../../shared/http'
import { isSessionExpired, type NewPlan, type Plan } from '../api/plansApi'
import { NETWORK_MESSAGE } from './planMessages'

interface PlanFormProps {
  onSubmit: (plan: NewPlan) => Promise<void>
  // Com `plan`, o formulário vira o de edição: campos preenchidos, Salvar e Cancelar.
  plan?: Plan
  onCancel?: () => void
}

type FieldErrors = Partial<Record<'name' | 'price', string[]>>

const INVALID_PRICE_MESSAGE = 'Informe um preço válido, como 19,90.'

// Aceita vírgula decimal pt-BR ("19,90"). Entrada que não é número não é enviada.
function parsePrice(text: string): number | undefined {
  const normalized = text.trim().replace(',', '.')
  if (normalized === '') return undefined
  const value = Number(normalized)
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : undefined
}

export function PlanForm({ onSubmit, plan, onCancel }: PlanFormProps) {
  const editing = plan !== undefined
  const idPrefix = editing ? 'plan-edit' : 'plan'
  const formRef = useRef<HTMLFormElement>(null)
  const [name, setName] = useState(plan?.name ?? '')
  const [price, setPrice] = useState(plan ? plan.price.toFixed(2).replace('.', ',') : '')
  const [submitting, setSubmitting] = useState(false)
  const [generalError, setGeneralError] = useState<string>()
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  useEffect(() => {
    if (editing) formRef.current?.querySelector('input')?.focus()
  }, [editing])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGeneralError(undefined)
    setFieldErrors({})

    const parsedPrice = parsePrice(price)
    if (parsedPrice === undefined) {
      setFieldErrors({ price: [INVALID_PRICE_MESSAGE] })
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({ name, price: parsedPrice })
      if (!editing) {
        setName('')
        setPrice('')
      }
    } catch (error) {
      // 401: o cliente HTTP já está levando ao login; não mostra erro técnico.
      if (isSessionExpired(error)) return
      const details = error instanceof ApiError ? error.details : undefined
      const next: FieldErrors = {}
      for (const { field, messages } of details ?? []) {
        if (field === 'name' || field === 'price') next[field] = messages
      }
      if (Object.keys(next).length > 0) {
        setFieldErrors(next)
      } else if (error instanceof NetworkError) {
        setGeneralError(NETWORK_MESSAGE)
      } else {
        setGeneralError(
          error instanceof Error ? error.message : 'Algo deu errado. Tente novamente.',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      aria-label={plan ? `Editar plano ${plan.name}` : undefined}
      className="flex flex-col gap-sm"
    >
      {generalError && (
        <div role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
          {generalError}
        </div>
      )}
      <TextField
        id={`${idPrefix}-name`}
        label="Nome"
        value={name}
        onChange={setName}
        autoComplete="off"
        errors={fieldErrors.name}
      />
      <TextField
        id={`${idPrefix}-price`}
        label="Preço (R$)"
        value={price}
        onChange={setPrice}
        inputMode="decimal"
        autoComplete="off"
        errors={fieldErrors.price}
      />
      <button
        type="submit"
        disabled={submitting}
        className="rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte disabled:cursor-not-allowed disabled:bg-desabilitado disabled:text-texto-suave"
      >
        {editing ? (submitting ? 'Salvando…' : 'Salvar') : submitting ? 'Criando…' : 'Criar plano'}
      </button>
      {editing && (
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-desabilitado px-sm py-xs font-semibold text-texto"
        >
          Cancelar
        </button>
      )}
    </form>
  )
}
