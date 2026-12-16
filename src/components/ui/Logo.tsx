import { Link } from 'react-router-dom'

interface LogoProps {
  /** Hide the wordmark and show only the play-button mark. */
  iconOnly?: boolean
  /** Show the small "demo" superscript when the app runs without Supabase. */
  showModeBadge?: boolean
  className?: string
}

/**
 * Mewtube logo: a red rounded play badge with two subtle cat ears, plus a
 * bold wordmark. "Mew" is regular weight, "tube" is bold, close to the
 * familiar video-site typography without copying any trademark.
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M13 22 L15 3 L31 13 Z" fill="var(--accent)" />
      <path d="M51 22 L49 3 L33 13 Z" fill="var(--accent)" />
      <rect x="5" y="13" width="54" height="46" rx="14" fill="var(--accent)" />
      <path d="M26 25 L44 36 L26 47 Z" fill="#ffffff" />
    </svg>
  )
}

export function Logo({ iconOnly = false, showModeBadge = false, className = '' }: LogoProps) {
  return (
    <Link
      to="/"
      aria-label="Mewtube home"
      data-testid="logo"
      className={`flex shrink-0 items-center gap-1 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-link ${className}`}
    >
      <LogoMark size={28} />
      {!iconOnly && (
        <span className="relative text-text text-[20px] leading-none font-bold tracking-[-0.05em] select-none">
          <span className="font-normal">Mew</span>tube
          {showModeBadge && (
            <sup
              data-testid="demo-mode-badge"
              title="Demo mode: data stays in this browser"
              className="text-text-secondary absolute -top-1.5 -right-5 text-[9px] font-medium tracking-normal"
            >
              demo
            </sup>
          )}
        </span>
      )}
    </Link>
  )
}
