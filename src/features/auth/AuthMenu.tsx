import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CircleUserRound, LogOut, Settings, UserRound } from 'lucide-react'
import { useAuth } from './auth-context'
import { useToast } from '@/features/toast/toast-context'
import { useClickOutside } from '@/hooks/useClickOutside'
import { Avatar } from '@/components/ui/Avatar'

/**
 * Account control in the header.
 *  - Signed out: a "Sign in" link to `/signin`.
 *  - Signed in: an avatar button with a menu for the You page, Settings and Sign out.
 */
export function AuthMenu() {
  const { user, isDemo, signOut } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => setOpen(false), [])
  useClickOutside(rootRef, close, open)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  const handleSignOut = async () => {
    await signOut()
    setOpen(false)
    showToast('Signed out')
    navigate('/')
  }

  if (!user) {
    return (
      <Link
        to="/signin"
        data-testid="sign-in-button"
        className="text-link border-link hover:bg-link/10 ml-0.5 inline-flex h-9 shrink-0 items-center gap-1 rounded-full border px-2.5 text-sm font-medium whitespace-nowrap sm:ml-1 sm:gap-1.5 sm:px-3"
      >
        <CircleUserRound size={24} aria-hidden="true" />
        <span>Sign in</span>
      </Link>
    )
  }

  const menuItemClass =
    'text-text hover:bg-menu-hover flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm'

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid="account-menu-button"
        className="hover:bg-hover ml-0.5 inline-flex items-center gap-2 rounded-full p-0.5 sm:ml-1"
      >
        <Avatar src={user.avatar_url} name={user.display_name} size={32} />
      </button>

      {open && (
        <div
          role="menu"
          data-testid="auth-menu"
          className="bg-menu shadow-menu animate-pop-in border-divider absolute top-[calc(100%+10px)] right-0 z-[60] w-[300px] max-w-[calc(100vw-16px)] rounded-xl border p-2"
        >
          <div className="flex items-center gap-3 px-2 py-2.5">
            <Avatar src={user.avatar_url} name={user.display_name} size={40} />
            <div className="min-w-0">
              <p className="text-text truncate text-base leading-5 font-medium">{user.display_name}</p>
              <p className="text-text-secondary truncate text-xs">{user.email}</p>
            </div>
          </div>

          <hr className="border-divider my-1.5" />

          <Link to="/feed/you" role="menuitem" onClick={close} className={menuItemClass}>
            <UserRound size={20} aria-hidden="true" />
            Your page
          </Link>
          <Link to="/settings" role="menuitem" onClick={close} className={menuItemClass}>
            <Settings size={20} aria-hidden="true" />
            Settings
          </Link>
          {isDemo && (
            <p className="text-text-secondary px-3 py-2 text-xs leading-4">
              <span className="text-text font-medium">Demo mode.</span> Your activity is stored only
              in this browser.
            </p>
          )}

          <hr className="border-divider my-1.5" />

          <button
            type="button"
            role="menuitem"
            onClick={() => void handleSignOut()}
            data-testid="sign-out-button"
            className={menuItemClass}
          >
            <LogOut size={20} aria-hidden="true" />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
