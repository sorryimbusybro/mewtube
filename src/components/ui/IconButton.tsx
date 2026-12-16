import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name; also shown as the native tooltip. */
  label: string
  children: ReactNode
}

/** 40px round icon button used across the header, sidebar and player. */
export function IconButton({ label, className = '', children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`text-text hover:bg-hover active:bg-active relative inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-colors duration-100 ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
