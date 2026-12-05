import type { FormEvent } from 'react'
import { TextField } from '../../../shared/form'
import { formatMoney } from '../../../shared/format'

interface CheckoutFormProps {
  sumCents: number
  paidTotal: string
  // Ausente quando o campo está em branco ou ilegível.
  paidTotalCents?: number
  paidTotalError?: string
  onPaidTotalChange: (value: string) => void
  // Motivo, dito à pessoa, para a compra ainda não poder ser confirmada.
  blockedReason?: string
  sending: boolean
  onConfirm: () => void
}

export default function CheckoutForm({
  sumCents,
  paidTotal,
  paidTotalCents,
  paidTotalError,
  onPaidTotalChange,
  blockedReason,
  sending,
  onConfirm,
}: CheckoutFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onConfirm()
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
        onChange={onPaidTotalChange}
        errors={paidTotalError ? [paidTotalError] : []}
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
