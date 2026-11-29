import { useState } from 'react'
import { createOrder, isAlreadyActive, type SubscriptionOrder } from '../api/subscriptionApi'
import { useAvailablePlans } from '../api/useAvailablePlans'
import { ActiveNotice } from '../components/ActiveNotice'
import { CardForm } from '../components/CardForm'
import { PlanCard } from '../components/PlanCard'

const button =
  'rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte disabled:cursor-not-allowed disabled:bg-desabilitado disabled:text-texto-suave'

export default function SubscriptionPage() {
  const { data: plans, error, loading, refetch } = useAvailablePlans()
  const [creating, setCreating] = useState(false)
  const [order, setOrder] = useState<SubscriptionOrder>()
  const [alreadyActive, setAlreadyActive] = useState(false)
  const [orderError, setOrderError] = useState<string>()

  async function handleSubscribe(planId: string) {
    setCreating(true)
    setOrderError(undefined)
    try {
      setOrder(await createOrder(planId))
    } catch (failure) {
      if (isAlreadyActive(failure)) setAlreadyActive(true)
      else
        setOrderError(failure instanceof Error ? failure.message : 'Algo deu errado. Tente novamente.')
    } finally {
      setCreating(false)
    }
  }

  async function handleCardSubmit() {
    // O envio do pagamento entra na Tarefa 10 do plano da #7.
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
                <CardForm priceCents={order.priceCents} onSubmit={handleCardSubmit} />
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
