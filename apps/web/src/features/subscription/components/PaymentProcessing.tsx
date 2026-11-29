// Aprovado ou em análise: o pedido segue pendente até a confirmação do Mercado Pago (#8).
export function PaymentProcessing() {
  return (
    <div role="status" className="rounded bg-sucesso-fundo p-sm text-sucesso">
      <p className="font-semibold">Processando pagamento</p>
      <p>
        O premium só é liberado quando o Mercado Pago confirmar o pagamento. Até lá, você
        continua no plano gratuito.
      </p>
    </div>
  )
}
