import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { AuthInput, AuthShell } from '@/features/auth/AuthCard'
import { safeNextPath } from '@/features/auth/auth-form'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** /signup — YouTube-style account creation card for demo and Supabase modes. */
export function SignUpPage() {
  const { user, isDemo, initializing, signUp, signInDemo, resendConfirmation } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))
  const nextQuery = next === '/' ? '' : `?next=${encodeURIComponent(next)}`

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)

  if (initializing) {
    return (
      <div className="mx-auto w-full max-w-[460px] px-4 py-12" aria-busy="true" aria-label="Loading">
        <div className="skeleton h-[540px] rounded-3xl" />
      </div>
    )
  }

  if (user && !pendingEmail) {
    return (
      <AuthShell
        testId="signup-page"
        title="You already have an account"
        subtitle={`Signed in to Mewtube as ${user.email}`}
      >
        <div className="flex flex-col gap-3">
          <Link
            to={next}
            className="bg-link flex h-11 items-center justify-center rounded-full text-sm font-medium text-white hover:opacity-90"
          >
            Continue to Mewtube
          </Link>
          <Link
            to="/settings"
            className="bg-chip hover:bg-chip-hover text-text flex h-11 items-center justify-center rounded-full text-sm font-medium"
          >
            Account settings
          </Link>
        </div>
      </AuthShell>
    )
  }

  if (pendingEmail) {
    return (
      <AuthShell
        testId="signup-page"
        title="Check your email"
        subtitle="One more step to finish your Mewtube account"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="bg-chip text-text flex size-16 items-center justify-center rounded-full">
            <MailCheck size={30} aria-hidden="true" />
          </span>
          <p className="text-text-secondary text-sm leading-6">
            We sent a confirmation link to{' '}
            <span className="text-text font-medium break-all">{pendingEmail}</span>. Open the link in
            that email, then sign in.
          </p>
          {notice && (
            <p role="status" className="text-link text-sm">
              {notice}
            </p>
          )}
          {error && (
            <p role="alert" className="text-accent text-sm">
              {error}
            </p>
          )}
          <button
            type="button"
            disabled={busy}
            data-testid="resend-confirmation-button"
            onClick={async () => {
              setError(null)
              setNotice(null)
              setBusy(true)
              const result = await resendConfirmation(pendingEmail)
              setBusy(false)
              if (result.error) setError(result.error)
              else setNotice('Confirmation email sent again.')
            }}
            className="bg-chip hover:bg-chip-hover text-text flex h-11 w-full items-center justify-center rounded-full text-sm font-medium disabled:opacity-60"
          >
            {busy ? 'Sending…' : 'Resend confirmation email'}
          </button>
          <Link
            to={`/signin${nextQuery}`}
            className="text-link text-sm font-medium hover:underline"
          >
            Back to sign in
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
    if (!isDemo && password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (!password) {
      setError('Choose a password.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setBusy(true)
    const result = await signUp(email, password, displayName || undefined)
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    if (result.needsEmailConfirmation) {
      setPendingEmail(email.trim())
      return
    }
    showToast('Account created')
    navigate(next, { replace: true })
  }

  return (
    <AuthShell
      testId="signup-page"
      title="Create your account"
      subtitle="to join Mewtube"
    >
      <div className="flex flex-col gap-5">
        {isDemo && (
          <div className="bg-chip rounded-xl px-4 py-3 text-xs leading-5">
            <p className="text-text font-medium">Demo mode is on</p>
            <p className="text-text-secondary mt-0.5">
              The account is saved only in this browser. Use any email and password; the password
              is not stored.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <AuthInput
            id="signup-name"
            label="Display name"
            type="text"
            value={displayName}
            onChange={setDisplayName}
            placeholder="How you appear on Mewtube"
            autoComplete="name"
            testId="auth-name-input"
            autoFocus
            hint="Optional. We use the part before @ in your email if you leave it empty."
          />
          <AuthInput
            id="signup-email"
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="you@example.com"
            autoComplete="email"
            testId="auth-email-input"
          />
          <AuthInput
            id="signup-password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder={isDemo ? 'Any password (not stored)' : 'At least 6 characters'}
            autoComplete="new-password"
            testId="auth-password-input"
          />
          <AuthInput
            id="signup-confirm-password"
            label="Confirm password"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Type your password again"
            autoComplete="new-password"
            testId="auth-confirm-password-input"
          />

          {error && (
            <p
              role="alert"
              data-testid="auth-error"
              className="border-accent/40 bg-accent/10 text-accent rounded-lg border px-3 py-2 text-sm"
            >
              {error}
            </p>
          )}

          <div className="mt-1 flex items-center justify-between gap-3">
            <Link
              to={`/signin${nextQuery}`}
              data-testid="signup-signin-link"
              className="text-link rounded-full px-1 text-sm font-medium hover:underline"
            >
              Sign in instead
            </Link>
            <button
              type="submit"
              disabled={busy}
              data-testid="auth-submit-button"
              className="bg-link flex h-11 items-center justify-center rounded-full px-7 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              {busy ? 'Creating…' : 'Create account'}
            </button>
          </div>
        </form>

        {isDemo && (
          <button
            type="button"
            onClick={() => void handleDemoSignIn()}
            disabled={busy}
            data-testid="demo-sign-in-button"
            className="bg-chip hover:bg-chip-hover text-text flex h-11 items-center justify-center rounded-full text-sm font-medium disabled:opacity-60"
          >
            Just looking? Demo sign in
          </button>
        )}

        <p className="text-text-secondary border-divider border-t pt-4 text-xs leading-5">
          {isDemo
            ? 'You can sign out at any time from the avatar menu.'
            : 'After you create the account, Supabase sends a confirmation link to your email. Open it, then sign in.'}
        </p>
      </div>
    </AuthShell>
  )
}
