interface PaymentNoticeProps {
  title?: string
  message: string
  actionLabel?: string
  onAction?: () => void
  disabled?: boolean
}

const button =
  'rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte disabled:cursor-not-allowed disabled:bg-desabilitado disabled:text-texto-suave'

// Aviso de erro do pagamento (recusa, falha do gateway, pedido inválido), com ação opcional.
export function PaymentNotice({ title, message, actionLabel, onAction, disabled }: PaymentNoticeProps) {
  return (
    <div className="flex flex-col gap-sm">
      <div role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
        {title && <p className="font-semibold">{title}</p>}
        <p>{message}</p>
      </div>
      {actionLabel && (
        <button type="button" onClick={onAction} disabled={disabled} className={button}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
