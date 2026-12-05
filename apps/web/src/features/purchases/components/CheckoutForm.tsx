import { useState, type FormEvent } from 'react'
import { TextField } from '../../../shared/form'
import { formatMoney } from '../../../shared/format'
import { parseCents } from '../itemValues'

interface CheckoutFormProps {
  sumCents: number
  paidTotal: string
  onPaidTotalChange: (value: string) => void
  // Motivo, dito à pessoa, para a compra ainda não poder ser confirmada.
  blockedReason?: string
  sending: boolean
  // Sem total quando o campo está em branco.
  onConfirm: (paidTotalCents?: number) => void
}

export default function CheckoutForm({
  sumCents,
  paidTotal,
  onPaidTotalChange,
  blockedReason,
  sending,
  onConfirm,
}: CheckoutFormProps) {
  // A mensagem só aparece na tentativa de confirmar, não a cada tecla.
  const [showError, setShowError] = useState(false)
  const typed = paidTotal.trim()
  const paidTotalCents = typed ? parseCents(typed) : undefined
  const unreadable = typed !== '' && paidTotalCents === undefined

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Total ilegível não pode ser enviado como se estivesse em branco.
    setShowError(unreadable)
    if (!unreadable) onConfirm(paidTotalCents)
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-label="Fechamento da compra"
      className="flex flex-col gap-sm rounded bg-superficie p-sm shadow-card"
    >
      <TextField
        id="purchase-paid-total"
        label="Total pago (R$, opcional)"
        inputMode="decimal"
        value={paidTotal}
        onChange={(value) => {
          setShowError(false)
          onPaidTotalChange(value)
        }}
        errors={showError ? ['O total pago deve ser um valor em reais, como 85,00.'] : []}
      />
      {paidTotalCents !== undefined && (
        <div
          role="group"
          aria-label="Diferença de caixa"
          className="flex justify-between gap-sm rounded bg-superficie-suave p-sm"
        >
          <span className="text-texto-suave">Diferença de caixa</span>
          <span className="font-semibold tabular-nums">
            {formatMoney(sumCents - paidTotalCents)}
          </span>
        </div>
      )}
      {blockedReason && (
        <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
          {blockedReason}
        </p>
      )}
      <button
        type="submit"
        disabled={sending}
        className="rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte disabled:bg-desabilitado disabled:text-texto"
      >
        {sending ? 'Enviando…' : 'Confirmar compra'}
      </button>
    </form>
  )
}
