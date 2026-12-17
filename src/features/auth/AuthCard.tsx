import { useState, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { authInputClass } from './auth-form'

interface AuthShellProps {
  title: string
  subtitle?: string
  testId: string
  children: ReactNode
}

/** Centered card shared by the sign-in and sign-up pages. */
export function AuthShell({ title, subtitle, testId, children }: AuthShellProps) {
  return (
    <div
      data-testid={testId}
      className="mx-auto flex w-full max-w-[460px] flex-col px-4 py-7 sm:py-12"
    >
      <div className="border-border bg-elevated shadow-menu rounded-3xl border p-5 sm:p-8">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <h1 className="text-text text-center text-2xl leading-8 font-normal">{title}</h1>
        {subtitle && (
          <p className="text-text-secondary mt-1.5 text-center text-sm leading-5">{subtitle}</p>
        )}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

interface AuthInputProps {
  id: string
  label: string
  type?: 'text' | 'email' | 'password'
  value: string
  onChange: (value: string) => void
  placeholder?: string
  autoComplete?: string
  testId?: string
  autoFocus?: boolean
  hint?: string
}

/** Labeled input with an optional show/hide toggle for passwords. */
export function AuthInput({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  testId,
  autoFocus,
  hint,
}: AuthInputProps) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  const describedBy = hint ? `${id}-hint` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-text text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && !show ? 'password' : type === 'password' ? 'text' : type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          data-testid={testId}
          autoFocus={autoFocus}
          aria-describedby={describedBy}
          className={`${authInputClass} ${isPassword ? 'pr-12' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((current) => !current)}
            aria-label={show ? 'Hide password' : 'Show password'}
            aria-pressed={show}
            data-testid={testId ? `${testId}-toggle` : undefined}
            className="text-text-secondary hover:text-text absolute top-1/2 right-1.5 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full hover:bg-hover"
          >
            {show ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
          </button>
        )}
      </div>
      {hint && (
        <p id={describedBy} className="text-text-secondary text-xs leading-4">
          {hint}
        </p>
      )}
    </div>
  )
}
