import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { AuthInput, AuthShell } from '@/features/auth/AuthCard'
import { safeNextPath } from '@/features/auth/auth-form'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** /forgot-password — request a Supabase password reset email. */
export function ForgotPasswordPage() {
  const { isDemo, initializing, resetPassword, signInDemo } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))
  const nextQuery = next === '/' ? '' : `?next=${encodeURIComponent(next)}`

  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  if (initializing) {
    return (
      <div className="mx-auto w-full max-w-[460px] px-4 py-12" aria-busy="true" aria-label="Loading">
        <div className="skeleton h-[360px] rounded-3xl" />
      </div>
    )
  }

  if (isDemo) {
    return (
      <AuthShell
        testId="forgot-password-page"
        title="Forgot password"
        subtitle="Demo mode does not use email passwords"
      >
        <div className="flex flex-col gap-4">
          <div className="bg-chip rounded-xl px-4 py-3 text-xs leading-5">
            <p className="text-text font-medium">Demo mode is on</p>
            <p className="text-text-secondary mt-0.5">
              Email password reset needs Supabase. In demo mode you can sign in with any email
              and password; nothing is stored as a real account.
            </p>
          </div>
          <button
            type="button"
            data-testid="demo-sign-in-button"
            onClick={async () => {
              await signInDemo()
              showToast('Signed in as Demo Viewer')
              navigate(next, { replace: true })
            }}
            className="bg-text text-bg hover:bg-text/90 flex h-11 items-center justify-center rounded-full text-sm font-medium"
          >
            Demo sign in
          </button>
          <Link
            to={`/signin${nextQuery}`}
            className="text-link inline-flex items-center justify-center text-sm font-medium hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      </AuthShell>
    )
  }

  if (sent) {
    return (
      <AuthShell
        testId="forgot-password-page"
        title="Check your email"
        subtitle="We sent a password reset link"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="bg-chip text-text flex size-16 items-center justify-center rounded-full">
            <MailCheck size={30} aria-hidden="true" />
          </span>
          <p className="text-text-secondary text-sm leading-6">
            If an account exists for{' '}
            <span className="text-text font-medium break-all">{email}</span>, open the reset link
            in that email to choose a new password.
          </p>
          {notice && <p role="status" className="text-link text-sm">{notice}</p>}
          {error && <p role="alert" className="text-accent text-sm">{error}</p>}
          <button
            type="button"
            disabled={busy}
            data-testid="resend-reset-button"
            onClick={async () => {
              setError(null)
              setNotice(null)
              setBusy(true)
              const result = await resetPassword(email)
              setBusy(false)
              if (result.error) setError(result.error)
              else setNotice('Reset email sent again.')
            }}
            className="bg-chip hover:bg-chip-hover text-text flex h-11 w-full items-center justify-center rounded-full text-sm font-medium disabled:opacity-60"
          >
            {busy ? 'Sending…' : 'Send again'}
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
    setBusy(true)
    const result = await resetPassword(email)
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setSent(true)
  }

  return (
    <AuthShell
      testId="forgot-password-page"
      title="Forgot password"
      subtitle="We'll email you a reset link"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <AuthInput
          id="forgot-email"
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          autoComplete="email"
          testId="auth-email-input"
          autoFocus
        />
        {error && (
          <p role="alert" data-testid="auth-error" className="text-accent text-sm">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          data-testid="auth-submit-button"
          className="bg-link text-bg flex h-11 items-center justify-center rounded-full text-sm font-medium hover:opacity-90 disabled:opacity-60"
        >
          {busy ? 'Sending…' : 'Send reset link'}
        </button>
        <Link
          to={`/signin${nextQuery}`}
          className="text-link inline-flex items-center justify-center text-sm font-medium hover:underline"
        >
          Back to sign in
        </Link>
      </form>
    </AuthShell>
  )
}
