import { BadgeCheck } from 'lucide-react'

/** Filled check badge shown next to verified channel names. */
export function VerifiedBadge({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center ${className}`} title="Verified channel">
      <BadgeCheck
        size={size}
        strokeWidth={2}
        aria-label="Verified"
        role="img"
        className="fill-text-secondary stroke-bg"
      />
    </span>
  )
}
