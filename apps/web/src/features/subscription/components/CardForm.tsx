import type { ComponentProps } from 'react'
import { CardPayment, initMercadoPago } from '@mercadopago/sdk-react'
import { usePaymentConfig } from '../api/usePaymentConfig'

interface CardFormProps {
  priceCents: number
  // E-mail da conta logada: o Brick o mostra, mas quem o usa na cobrança é o servidor.
  email: string
  onSubmit: ComponentProps<typeof CardPayment>['onSubmit']
}

// A Public Key é pública por desenho e vem da API. O Access Token nunca vem para o front.
let initializedKey: string | undefined
function initOnce(publicKey: string) {
  if (initializedKey === publicKey) return
  initMercadoPago(publicKey, { locale: 'pt-BR' })
  initializedKey = publicKey
}

// Card Payment Brick oficial: o cartão vira token no navegador, sem passar pelo Pyla.
export function CardForm({ priceCents, email, onSubmit }: CardFormProps) {
  const { data: config, error, loading, refetch } = usePaymentConfig()

  if (loading) {
    return (
      <p role="status" className="text-corpo text-texto-suave">
        Carregando…
      </p>
    )
  }

  if (error || !config) {
    return (
      <>
        <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
          {error?.message ?? 'Algo deu errado. Tente novamente.'}
        </p>
        <button
          type="button"
          onClick={refetch}
          className="rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte"
        >
          Tentar de novo
        </button>
      </>
    )
  }

  initOnce(config.publicKey)
  return (
    <section aria-label="Pagamento com cartão" className="flex flex-col gap-sm">
      <CardPayment initialization={{ amount: priceCents / 100, payer: { email } }} onSubmit={onSubmit} />
    </section>
  )
}
