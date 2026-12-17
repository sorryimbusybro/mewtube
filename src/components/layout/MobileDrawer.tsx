import { useEffect } from 'react'
import { X } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { IconButton } from '@/components/ui/IconButton'
import { Sidebar } from './Sidebar'

interface MobileDrawerProps {
  onClose: () => void
  showModeBadge?: boolean
}

/** Full-height slide-over sidebar for screens below 1024px. */
export function MobileDrawer({ onClose, showModeBadge = false }: MobileDrawerProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
      <button
        type="button"
        aria-label="Close menu"
        data-testid="drawer-backdrop"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-black/60"
      />
      <div
        data-testid="mobile-drawer"
        className="bg-bg animate-drawer-in absolute inset-y-0 left-0 flex w-60 max-w-[82vw] flex-col shadow-menu"
      >
        <div className="flex h-14 shrink-0 items-center gap-1 px-2">
          <IconButton label="Close menu" onClick={onClose} data-testid="drawer-close">
            <X size={24} />
          </IconButton>
          <Logo showModeBadge={showModeBadge} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <Sidebar inDrawer onNavigate={onClose} />
        </div>
      </div>
    </div>
  )
}
