import { useId, type ComponentType } from 'react'
import { Link, useOutletContext } from 'react-router'
import {
  AccountIcon,
  ArrowForwardIcon,
  BagIcon,
  ChartIcon,
  ScaleIcon,
  SlidersIcon,
  StarIcon,
} from '../../../shared/ui/icons'
import type { Session } from '../api/authApi'

type Shortcut = {
  to: string
  title: string
  hint: string
  Icon: ComponentType<{ className?: string }>
  highlight?: boolean
}

const shortcuts: Shortcut[] = [
  {
    to: '/compras',
    title: 'Minhas compras',
    hint: 'Veja e edite suas compras',
    Icon: BagIcon,
  },
  {
    to: '/resumo',
    title: 'Resumo do mês',
    hint: 'Acompanhe seus gastos',
    Icon: ChartIcon,
  },
  {
    to: '/comparar',
    title: 'Comparar preços',
    hint: 'Calculadora de custo por unidade',
    Icon: ScaleIcon,
  },
  {
    to: '/assinatura',
    title: 'Assinar o premium',
    hint: 'Desbloqueie o histórico completo',
    Icon: StarIcon,
    highlight: true,
  },
]

const adminShortcut: Shortcut = {
  to: '/admin/planos',
  title: 'Gerenciar planos',
  hint: 'Cadastre e edite os planos',
  Icon: SlidersIcon,
}

function ShortcutCard({ to, title, hint, Icon, highlight }: Shortcut) {
  const id = useId()
  const frame = highlight
    ? 'border-atencao/60 bg-atencao-fundo/25 hover:bg-atencao-fundo/40'
    : 'border-desabilitado/60 bg-superficie hover:bg-superficie-suave'
  const badge = highlight
    ? 'bg-atencao-fundo text-texto'
    : 'bg-superficie-media text-primaria group-hover:bg-primaria group-hover:text-superficie'

  return (
    <li>
      <Link
        to={to}
        aria-labelledby={`${id}-titulo`}
        aria-describedby={`${id}-apoio`}
        className={`group flex items-center justify-between gap-sm rounded-lg border p-sm transition-all hover:-translate-y-0.5 hover:border-primaria hover:shadow-card motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${frame}`}
      >
        <span className="flex min-w-0 items-center gap-sm">
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded transition-colors ${badge}`}
          >
            <Icon className="size-6" />
          </span>
          <span className="min-w-0">
            <span id={`${id}-titulo`} className="block text-titulo-card font-bold text-texto">
              {title}
            </span>
            <span id={`${id}-apoio`} className="block text-legenda text-texto-suave">
              {hint}
            </span>
          </span>
        </span>
        <ArrowForwardIcon className="size-5 shrink-0 text-texto-suave transition-transform group-hover:translate-x-0.5 group-hover:text-primaria motion-reduce:transition-none" />
      </Link>
    </li>
  )
}

export default function HomePage() {
  const session = useOutletContext<Session>()
  const items = session.role === 'ADMIN' ? [...shortcuts, adminShortcut] : shortcuts

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-lg p-sm pt-lg">
      <header className="flex flex-col items-start gap-xs">
        <h1 className="font-display text-titulo-pagina text-primaria-forte">Home</h1>
        <p className="inline-flex items-center gap-xs rounded-full bg-superficie-suave px-sm py-xxs text-legenda text-texto-suave">
          <AccountIcon className="size-5 text-primaria" />
          <span>
            Logado como <strong className="font-semibold text-texto">{session.email}</strong>
          </span>
        </p>
      </header>
      <nav aria-label="Navegação da área interna">
        <ul className="grid grid-cols-1 gap-sm sm:grid-cols-2">
          {items.map((item) => (
            <ShortcutCard key={item.to} {...item} />
          ))}
        </ul>
      </nav>
    </main>
  )
}
