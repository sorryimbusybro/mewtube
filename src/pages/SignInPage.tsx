import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { LogOut, Settings, UserRound } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { AuthInput, AuthShell } from '@/features/auth/AuthCard'
import { safeNextPath } from '@/features/auth/auth-form'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** /signin — YouTube-style sign-in card with demo and Supabase email/password modes. */
export function SignInPage() {
  const { user, isDemo, initializing, signIn, signInDemo, signOut } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))
  const nextQuery = next === '/' ? '' : `?next=${encodeURIComponent(next)}`

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (initializing) {
    return (
      <div className="mx-auto w-full max-w-[460px] px-4 py-12" aria-busy="true" aria-label="Loading">
        <div className="skeleton h-[420px] rounded-3xl" />
      </div>
    )
  }

  if (user) {
    return (
      <AuthShell
        testId="signin-page"
        title="You're signed in"
        subtitle={`Signed in to Mewtube as ${user.email}`}
      >
        <div className="flex flex-col gap-4">
          <div className="border-divider flex items-center gap-3 rounded-2xl border p-3">
            <Avatar src={user.avatar_url} name={user.display_name} size={48} />
            <div className="min-w-0">
              <p className="text-text truncate text-base font-medium">{user.display_name}</p>
              <p className="text-text-secondary truncate text-xs">{user.email}</p>
            </div>
          </div>
          <Link
            to={next}
            data-testid="signin-continue-button"
            className="bg-link text-bg flex h-11 items-center justify-center rounded-full text-sm font-medium hover:opacity-90"
          >
            Continue to Mewtube
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/settings"
              className="bg-chip hover:bg-chip-hover text-text flex h-10 items-center justify-center gap-2 rounded-full text-sm font-medium"
            >
              <Settings size={18} aria-hidden="true" />
              Settings
            </Link>
            <button
              type="button"
              data-testid="sign-out-button"
              onClick={() => {
                void signOut().then(() => showToast('Signed out'))
              }}
              className="bg-chip hover:bg-chip-hover text-text flex h-10 items-center justify-center gap-2 rounded-full text-sm font-medium"
            >
              <LogOut size={18} aria-hidden="true" />
              Sign out
            </button>
          </div>
          <Link
            to="/feed/you"
            className="text-link inline-flex items-center justify-center gap-1.5 text-sm font-medium hover:underline"
          >
            <UserRound size={16} aria-hidden="true" />
            Go to your page
          </Link>
        </div>
      </AuthShell>
    )
  }

  const handleDemoSignIn = async () => {
    setError(null)
    setBusy(true)
    await signInDemo()
    setBusy(false)
    showToast('Signed in as Demo Viewer')
    navigate(next, { replace: true })
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (!email.trim()) {
      setError('Enter your email address.')
      return
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError('Enter a valid email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }
    setBusy(true)
    const result = await signIn(email, password)
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    showToast('Signed in')
    navigate(next, { replace: true })
  }

  return (
    <AuthShell
      testId="signin-page"
      title="Sign in"
      subtitle="to continue to Mewtube"
    >
      <div className="flex flex-col gap-5">
        {isDemo && (
          <>
            <div className="bg-chip rounded-xl px-4 py-3 text-xs leading-5">
              <p className="text-text font-medium">Demo mode is on</p>
              <p className="text-text-secondary mt-0.5">
                No account is needed. Any email and password work, and your data stays in this
                browser.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleDemoSignIn()}
              disabled={busy}
              data-testid="demo-sign-in-button"
              className="bg-text text-bg hover:bg-text/90 flex h-11 items-center justify-center rounded-full text-sm font-medium disabled:opacity-60"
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <AuthInput
            id="signin-email"
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="you@example.com"
            autoComplete="email"
            testId="auth-email-input"
            autoFocus
          />
          <AuthInput
            id="signin-password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder={isDemo ? 'Any password (not stored)' : 'Your password'}
            autoComplete="current-password"
            testId="auth-password-input"
          />

          <div className="flex justify-end">
            <Link
              to={`/forgot-password${nextQuery}`}
              data-testid="signin-forgot-password-link"
              className="text-link text-sm font-medium hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          {error && (
            <p
              role="alert"
              data-testid="auth-error"
              className="text-accent text-sm"
            >
              {error}
            </p>
          )}

          <div className="mt-1 flex items-center justify-between gap-3">
            <Link
              to={`/signup${nextQuery}`}
              data-testid="signin-create-account-link"
              className="text-link rounded-full px-1 text-sm font-medium hover:underline"
            >
              Create account
            </Link>
            <button
              type="submit"
              disabled={busy}
              data-testid="auth-submit-button"
              className="bg-link text-bg flex h-11 items-center justify-center rounded-full px-7 text-sm font-medium hover:opacity-90 disabled:opacity-60"
            >
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        </form>

        <p className="text-text-secondary border-divider border-t pt-4 text-xs leading-5">
          {isDemo
            ? 'Demo sign in creates a local session. Clear site data or use Settings to reset demo data.'
            : 'Mewtube uses Supabase Auth for email and password sign in. Your project keys stay in the environment file.'}
        </p>
      </div>
    </AuthShell>
  )
}
