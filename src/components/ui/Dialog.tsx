import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  testId?: string
  maxWidthClass?: string
  bodyClassName?: string
}

/**
 * Shared YouTube-style rounded dialog: dim backdrop, Escape and backdrop click
 * close, neutral surface, scrollable body and a footer for action buttons.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  testId,
  maxWidthClass = 'max-w-[420px]',
  bodyClassName = 'px-4 pb-3',
}: DialogProps) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/60"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testId}
        className={`bg-menu text-text shadow-menu border-divider animate-pop-in relative flex max-h-[85dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-xl border`}
      >
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
          <h2 className="text-text min-w-0 truncate text-base font-medium">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onDoubleClick={(event) => event.stopPropagation()}
            onClick={onClose}
            data-testid={testId ? `${testId}-close` : undefined}
            className="text-text hover:bg-hover inline-flex size-8 shrink-0 items-center justify-center rounded-full"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className={`min-h-0 flex-1 overflow-y-auto ${bodyClassName}`}>{children}</div>
        {footer && (
          <div className="border-divider flex items-center justify-end gap-2 border-t px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
