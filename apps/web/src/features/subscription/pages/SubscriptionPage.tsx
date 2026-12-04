import { useState } from 'react'
import { useOutletContext } from 'react-router'
import { ApiError } from '../../../shared/http'
import {
  createOrder,
  isAlreadyActive,
  payOrder,
  type CardFormData,
  type SubscriptionOrder,
} from '../api/subscriptionApi'
import { useAvailablePlans } from '../api/useAvailablePlans'
import { ActiveNotice } from '../components/ActiveNotice'
import { CardForm } from '../components/CardForm'
import { PaymentNotice } from '../components/PaymentNotice'
import { PaymentProcessing } from '../components/PaymentProcessing'
import { PlanCard } from '../components/PlanCard'

// Resultado do pagamento que tira o formulário da tela.
type Outcome =
  | { kind: 'processing' }
  | { kind: 'paid' }
  | { kind: 'refused' }
  | { kind: 'invalid'; message: string }

const button =
  'rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte disabled:cursor-not-allowed disabled:bg-desabilitado disabled:text-texto-suave'

export default function SubscriptionPage() {
  // A sessão vem do RequireSession pelo Outlet context; só o e-mail interessa aqui.
  const { email } = useOutletContext<{ email: string }>()
  const { data: plans, error, loading, refetch } = useAvailablePlans()
  const [creating, setCreating] = useState(false)
  const [order, setOrder] = useState<SubscriptionOrder>()
  const [alreadyActive, setAlreadyActive] = useState(false)
  const [orderError, setOrderError] = useState<string>()
  const [outcome, setOutcome] = useState<Outcome>()
  const [submitError, setSubmitError] = useState<string>()

  async function handleSubscribe(planId: string) {
    setCreating(true)
    setOrderError(undefined)
    try {
      setOrder(await createOrder(planId))
      setOutcome(undefined)
      setSubmitError(undefined)
    } catch (failure) {
      if (isAlreadyActive(failure)) setAlreadyActive(true)
      else
        setOrderError(failure instanceof Error ? failure.message : 'Algo deu errado. Tente novamente.')
    } finally {
      setCreating(false)
    }
  }

  // Rejeita quando o envio falha: o Brick mostra o próprio erro e deixa enviar de novo.
  async function handleCardSubmit(formData: CardFormData) {
    if (!order) return
    setSubmitError(undefined)
    try {
      const result = await payOrder(order.id, formData)
      // Aprovado ou em análise: o pedido segue pendente (a ativação é da #8).
      setOutcome({ kind: result.orderStatus === 'REFUSED' ? 'refused' : 'processing' })
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : 'Algo deu errado. Tente novamente.'
      if (failure instanceof ApiError && (failure.status === 409 || failure.status === 404)) {
        setOutcome({ kind: 'invalid', message })
      } else {
        setSubmitError(message)
      }
      throw failure
    }
  }

  function startOver() {
    setOrder(undefined)
    setOutcome(undefined)
    setSubmitError(undefined)
  }

  function renderOrder(current: SubscriptionOrder) {
    if (outcome?.kind === 'processing')
      return (
        <PaymentProcessing
          orderId={current.id}
          onSettled={(status) => {
            if (status === 'PAID') setOutcome({ kind: 'paid' })
            else if (status === 'REFUSED') setOutcome({ kind: 'refused' })
          }}
        />
      )
    if (outcome?.kind === 'paid')
      return <ActiveNotice title="Premium ativo" message="Pagamento confirmado. Sua assinatura está ativa." />
    if (outcome?.kind === 'refused')
      return (
        <PaymentNotice
          title="Pagamento recusado"
          message="O pagamento não foi aprovado e você continua no plano gratuito. Você pode tentar de novo."
          actionLabel="Tentar de novo"
          onAction={() => handleSubscribe(current.planId)}
          disabled={creating}
        />
      )
    if (outcome?.kind === 'invalid')
      return <PaymentNotice message={outcome.message} actionLabel="Começar de novo" onAction={startOver} />
    return (
      <>
        {submitError && <PaymentNotice message={submitError} />}
        <CardForm priceCents={current.priceCents} email={email} onSubmit={handleCardSubmit} />
      </>
    )
  }

  return (
    <main className="mx-auto flex max-w-formulario flex-col gap-md p-sm pt-xl">
      <h1 className="font-display text-titulo-pagina text-primaria-forte">Assinatura Premium</h1>
      <p className="text-corpo text-texto-suave">
        Escolha o plano e libere os recursos completos do Pyla.
      </p>

      {loading && (
        <p role="status" className="text-corpo text-texto-suave">
          Carregando…
        </p>
      )}

      {error && (
        <>
          <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
            {error.message}
          </p>
          <button type="button" onClick={refetch} className={button}>
            Tentar de novo
          </button>
        </>
      )}

      {alreadyActive && <ActiveNotice />}

      {orderError && (
        <p role="alert" className="rounded bg-perigo-fundo p-sm text-perigo">
          {orderError}
        </p>
      )}

      {plans && plans.length === 0 && (
        <p className="text-corpo text-texto-suave">Nenhum plano disponível no momento.</p>
      )}

      {plans && plans.length > 0 && (
        <ul className="flex flex-col gap-md">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan}>
              {order?.planId === plan.id ? (
                renderOrder(order)
              ) : (
                <button
                  type="button"
                  aria-label={`Assinar ${plan.name}`}
                  disabled={creating || alreadyActive}
                  onClick={() => handleSubscribe(plan.id)}
                  className={button}
                >
                  Assinar
                </button>
              )}
            </PlanCard>
          ))}
        </ul>
      )}
    </main>
  )
}
