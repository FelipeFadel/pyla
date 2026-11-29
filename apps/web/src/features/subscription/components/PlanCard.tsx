import type { ReactNode } from 'react'
import type { AvailablePlan } from '../api/subscriptionApi'

const BENEFITS = [
  'Histórico completo de preços',
  'Evolução do gasto',
  'Comparação entre lojas',
  'Exportação',
]

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

interface PlanCardProps {
  plan: AvailablePlan
  // Botão "Assinar" ou, depois que o pedido existe, o formulário de cartão.
  children: ReactNode
}

export function PlanCard({ plan, children }: PlanCardProps) {
  return (
    <li className="flex flex-col gap-sm rounded bg-superficie p-md shadow-card">
      <h2 className="text-titulo-card font-semibold text-primaria-forte">{plan.name}</h2>
      <p className="text-numero font-bold text-primaria">{brl.format(plan.price)} / mês</p>
      <ul className="flex flex-col gap-xs">
        {BENEFITS.map((benefit) => (
          <li key={benefit} className="flex items-center gap-xs text-corpo text-texto">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0 fill-sucesso">
              <path d="M7.7 13.6 4.4 10.3l-1.4 1.4 4.7 4.7L17 7.1l-1.4-1.4z" />
            </svg>
            {benefit}
          </li>
        ))}
      </ul>
      {children}
    </li>
  )
}
