import type { ComponentProps, ReactNode } from 'react'

interface FieldProps {
  id: string
  label: string
  errors?: string[]
  hint?: string
  // Recebe o que o controle precisa para se ligar ao rótulo, à dica e ao erro.
  // `className` não traz fundo nem respiro lateral: cada controle escolhe os seus.
  children: (control: ControlProps) => ReactNode
}

interface ControlProps {
  id: string
  name: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
  className: string
}

export function Field({ id, label, errors = [], hint, children }: FieldProps) {
  const errorId = `${id}-erro`
  const hintId = `${id}-dica`
  const hasError = errors.length > 0

  return (
    <div className="flex min-w-0 flex-col gap-xxs">
      <label htmlFor={id} className="text-legenda font-semibold text-texto">
        {label}
      </label>
      {children({
        id,
        name: id,
        'aria-invalid': hasError,
        'aria-describedby': hasError ? errorId : hint ? hintId : undefined,
        className: `w-full rounded border ${hasError ? 'border-perigo' : 'border-desabilitado'} py-xs text-texto`,
      })}
      {hint && (
        <p id={hintId} className="text-legenda text-texto-suave">
          {hint}
        </p>
      )}
      {hasError && (
        <p id={errorId} className="flex items-center gap-xxs text-legenda text-perigo">
          <svg
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 shrink-0"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <span>{errors.join(' ')}</span>
        </p>
      )}
    </div>
  )
}

interface ValueFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  errors?: string[]
}

type TextFieldProps = ValueFieldProps &
  Pick<ComponentProps<'input'>, 'inputMode' | 'autoComplete'> & { type?: 'text' | 'date' }

export function TextField({
  id,
  label,
  value,
  onChange,
  errors,
  type = 'text',
  inputMode,
  autoComplete = 'off',
}: TextFieldProps) {
  return (
    <Field id={id} label={label} errors={errors}>
      {({ className, ...control }) => (
        <input
          {...control}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${className} bg-superficie px-sm`}
        />
      )}
    </Field>
  )
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  errors,
  children,
}: ValueFieldProps & { children: ReactNode }) {
  return (
    <Field id={id} label={label} errors={errors}>
      {({ className, ...control }) => (
        <select
          {...control}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${className} bg-superficie-suave px-sm`}
        >
          {children}
        </select>
      )}
    </Field>
  )
}
