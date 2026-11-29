import { useOrderStatus } from '../api/useOrderStatus'

interface PaymentProcessingProps {
  orderId: string
  onSettled: (status: string) => void
}

// Aprovado ou em análise: o pedido segue pendente até o webhook do Mercado Pago confirmar.
export function PaymentProcessing({ orderId, onSettled }: PaymentProcessingProps) {
  useOrderStatus(orderId, onSettled)
  return (
    <div role="status" className="rounded bg-sucesso-fundo p-sm text-sucesso">
      <p className="font-semibold">Estamos confirmando seu pagamento</p>
      <p>
        O premium só é liberado quando o Mercado Pago confirmar o pagamento. Até lá, você continua no plano
        gratuito.
      </p>
    </div>
  )
}
