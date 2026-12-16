import { useCallback, useRef, useState, type FormEvent } from 'react'
import { CircleUserRound, LogOut } from 'lucide-react'
import { useAuth } from './auth-context'
import { useToast } from '@/features/toast/toast-context'
import { useClickOutside } from '@/hooks/useClickOutside'
import { Avatar } from '@/components/ui/Avatar'

/**
 * Sign in / account popover.
 *  - Demo mode: "Demo sign in" (one click) and an email form that accepts anything.
 *  - Supabase mode: real email + password sign in / sign up.
 * Piece 2 replaces this with full auth pages; the auth context stays the same.
 */
export function AuthMenu() {
  const { user, isDemo, signIn, signUp, signInDemo, signOut } = useAuth()
  const { showToast } = useToast()
  const [open, setOpen] = useState(false)
  const [formMode, setFormMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => setOpen(false), [])
  useClickOutside(rootRef, close, open)

  const toggle = () => {
    setOpen((value) => !value)
    setError(null)
    setNotice(null)
  }

  const handleDemoSignIn = async () => {
    setBusy(true)
    await signInDemo()
    setBusy(false)
    setOpen(false)
    showToast('Signed in as Demo Viewer')
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (!email.trim()) {
      setError('Enter your email address.')
      return
    }
    if (!isDemo && password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    setBusy(true)
    const result =
      formMode === 'signin'
        ? await signIn(email, password)
        : await signUp(email, password, displayName || undefined)
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    if (result.needsEmailConfirmation) {
      setNotice('Check your inbox to confirm your email, then sign in.')
      return
    }
    setOpen(false)
    showToast(formMode === 'signin' ? 'Signed in' : 'Account created')
  }

  const handleSignOut = async () => {
    await signOut()
    setOpen(false)
    showToast('Signed out')
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-border bg-search px-3 text-sm text-text placeholder:text-text-secondary outline-none focus:border-link'

  return (
    <div ref={rootRef} className="relative">
      {user ? (
        <button
          type="button"
          onClick={toggle}
          aria-label="Account menu"
          aria-haspopup="menu"
          aria-expanded={open}
          data-testid="account-menu-button"
          className="ml-1 inline-flex items-center gap-2 rounded-full p-0.5 hover:bg-hover"
        >
          <Avatar src={user.avatar_url} name={user.display_name} size={32} />
        </button>
      ) : (
        <button
          type="button"
          onClick={toggle}
          aria-haspopup="menu"
          aria-expanded={open}
          data-testid="sign-in-button"
          className="text-link border-link hover:bg-link/10 ml-1 inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-sm font-medium sm:px-3"
        >
          <CircleUserRound size={22} aria-hidden="true" />
          <span className="hidden sm:inline">Sign in</span>
        </button>
      )}

      {open && (
        <div
          role="menu"
          data-testid="auth-menu"
          className="bg-menu shadow-menu animate-pop-in border-divider absolute top-[calc(100%+10px)] right-0 z-[60] w-[320px] max-w-[calc(100vw-16px)] rounded-xl border p-4"
        >
          {user ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <Avatar src={user.avatar_url} name={user.display_name} size={40} />
                <div className="min-w-0">
                  <p className="text-text truncate text-base font-medium">{user.display_name}</p>
                  <p className="text-text-secondary truncate text-xs">{user.email}</p>
                </div>
              </div>
              {isDemo && (
                <p className="text-text-secondary rounded-lg bg-chip px-3 py-2 text-xs leading-4">
                  <span className="text-text font-medium">Demo mode.</span> Your activity is stored
                  only in this browser.
                </p>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                data-testid="sign-out-button"
                className="bg-chip hover:bg-chip-hover text-text flex h-9 items-center justify-center gap-2 rounded-full text-sm font-medium"
              >
                <LogOut size={18} aria-hidden="true" />
                Sign out
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                <h2 className="text-text text-base font-medium">
                  {formMode === 'signin' ? 'Sign in to Mewtube' : 'Create your Mewtube account'}
                </h2>
                {isDemo && (
                  <p className="text-text-secondary mt-1 text-xs leading-4">
                    <span className="text-text font-medium">Demo mode</span> · no account needed,
                    data stays in your browser.
                  </p>
                )}
              </div>

              {isDemo && (
                <>
                  <button
                    type="button"
                    onClick={handleDemoSignIn}
                    disabled={busy}
                    data-testid="demo-sign-in-button"
                    className="bg-text text-bg hover:bg-text/90 flex h-9 items-center justify-center rounded-full text-sm font-medium"
                  >
                    Demo sign in
                  </button>
                  <div className="text-text-secondary flex items-center gap-3 text-xs">
                    <span className="bg-divider h-px flex-1" />
                    or continue with email
                    <span className="bg-divider h-px flex-1" />
                  </div>
                </>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-2.5" noValidate>
                {formMode === 'signup' && (
                  <label className="flex flex-col gap-1 text-xs text-text-secondary">
                    Display name
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="How you appear on Mewtube"
                      autoComplete="name"
                      className={inputClass}
                    />
                  </label>
                )}
                <label className="flex flex-col gap-1 text-xs text-text-secondary">
                  Email
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    data-testid="auth-email-input"
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-text-secondary">
                  Password
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isDemo ? 'Any password (not stored)' : 'At least 6 characters'}
                    autoComplete={formMode === 'signin' ? 'current-password' : 'new-password'}
                    data-testid="auth-password-input"
                    className={inputClass}
                  />
                </label>
                {error && (
                  <p role="alert" className="text-accent text-xs">
                    {error}
                  </p>
                )}
                {notice && (
                  <p role="status" className="text-link text-xs">
                    {notice}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  data-testid="auth-submit-button"
                  className="bg-chip hover:bg-chip-hover text-text flex h-9 items-center justify-center rounded-full text-sm font-medium disabled:opacity-60"
                >
                  {busy ? 'Please wait…' : formMode === 'signin' ? 'Sign in' : 'Create account'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setFormMode((m) => (m === 'signin' ? 'signup' : 'signin'))
                  setError(null)
                  setNotice(null)
                }}
                className="text-link text-xs font-medium hover:underline"
              >
                {formMode === 'signin'
                  ? 'New to Mewtube? Create an account'
                  : 'Already have an account? Sign in'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
