import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
}

/** Centered empty state used by the grid, search and coming-soon pages. */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div
      data-testid="empty-state"
      className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center sm:py-24"
    >
      <div className="bg-chip text-text-secondary mb-5 flex size-20 items-center justify-center rounded-full">
        {icon}
      </div>
      <h2 className="text-text text-xl font-medium sm:text-2xl">{title}</h2>
      {description && <p className="text-text-secondary mt-2 text-sm leading-5">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
