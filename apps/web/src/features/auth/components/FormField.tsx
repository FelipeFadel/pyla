import { useState } from 'react'
import { Field } from '../../../shared/form'

interface FormFieldProps {
  id: string
  label: string
  type: 'email' | 'password'
  value: string
  onChange: (value: string) => void
  autoComplete: string
  placeholder?: string
  maxLength?: number
  errors?: string[]
  hint?: string
}

function EyeIcon({ crossed }: { crossed: boolean }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
      {crossed && <path d="M3 3l18 18" />}
    </svg>
  )
}

export function FormField({
  id,
  label,
  type,
  value,
  onChange,
  autoComplete,
  placeholder,
  maxLength,
  errors,
  hint,
}: FormFieldProps) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'

  return (
    <Field id={id} label={label} errors={errors} hint={hint}>
      {({ className, ...control }) => (
        <div className="relative">
          <input
            {...control}
            type={isPassword && visible ? 'text' : type}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            autoComplete={autoComplete}
            placeholder={placeholder}
            maxLength={maxLength}
            required
            className={`${className} bg-superficie pl-sm ${isPassword ? 'pr-xl' : 'pr-sm'}`}
          />
          {isPassword && (
            <button
              type="button"
              aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
              aria-pressed={visible}
              onClick={() => setVisible((current) => !current)}
              className="absolute inset-y-0 right-0 flex items-center px-xs text-texto-suave"
            >
              <EyeIcon crossed={visible} />
            </button>
          )}
        </div>
      )}
    </Field>
  )
}
