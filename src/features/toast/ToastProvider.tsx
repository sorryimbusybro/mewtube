import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { ToastContext } from './toast-context'

interface ToastState {
  id: number
  message: string
}

/** One small bottom-center snackbar, YouTube style. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const timer = useRef<number | null>(null)

  const showToast = useCallback((message: string) => {
    if (timer.current) window.clearTimeout(timer.current)
    setToast({ id: Date.now(), message })
    timer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex justify-center px-4 md:bottom-6"
      >
        {toast && (
          <div
            key={toast.id}
            data-testid="toast"
            className="animate-fade-in bg-text text-bg max-w-[90vw] rounded-lg px-4 py-3 text-sm font-medium shadow-menu"
          >
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
