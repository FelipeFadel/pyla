import type { ComponentProps } from 'react'
import { CardPayment, initMercadoPago } from '@mercadopago/sdk-react'

// A Public Key é pública por desenho. O Access Token nunca vem para o front.
initMercadoPago(import.meta.env.VITE_MP_PUBLIC_KEY, { locale: 'pt-BR' })

interface CardFormProps {
  priceCents: number
  onSubmit: ComponentProps<typeof CardPayment>['onSubmit']
}

// Card Payment Brick oficial: o cartão vira token no navegador, sem passar pelo Pyla.
export function CardForm({ priceCents, onSubmit }: CardFormProps) {
  return (
    <section aria-label="Pagamento com cartão" className="flex flex-col gap-sm">
      <CardPayment initialization={{ amount: priceCents / 100 }} onSubmit={onSubmit} />
    </section>
  )
}
