import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { AuthInput, AuthShell } from '@/features/auth/AuthCard'

/** /reset-password — set a new password from a Supabase recovery session. */
export function ResetPasswordPage() {
  const { user, isDemo, initializing, updatePassword, signInDemo } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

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
        testId="reset-password-page"
        title="Reset password"
        subtitle="Demo mode does not use email passwords"
      >
        <div className="flex flex-col gap-4">
          <div className="bg-chip rounded-xl px-4 py-3 text-xs leading-5">
            <p className="text-text font-medium">Demo mode is on</p>
            <p className="text-text-secondary mt-0.5">
              Password reset needs Supabase. In demo mode you can sign in with any email and
              password.
            </p>
          </div>
          <button
            type="button"
            data-testid="demo-sign-in-button"
            onClick={async () => {
              await signInDemo()
              showToast('Signed in as Demo Viewer')
              navigate('/', { replace: true })
            }}
            className="bg-text text-bg hover:bg-text/90 flex h-11 items-center justify-center rounded-full text-sm font-medium"
          >
            Demo sign in
          </button>
          <Link
            to="/signin"
            className="text-link inline-flex items-center justify-center text-sm font-medium hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      </AuthShell>
    )
  }

  if (!user) {
    return (
      <AuthShell
        testId="reset-password-page"
        title="Reset password"
        subtitle="This reset link is invalid or expired"
      >
        <div className="flex flex-col gap-4">
          <p className="text-text-secondary text-sm leading-6">
            Open the reset link from your email again, or request a new one.
          </p>
          <Link
            to="/forgot-password"
            data-testid="request-new-reset-link"
            className="bg-link text-bg flex h-11 items-center justify-center rounded-full text-sm font-medium hover:opacity-90"
          >
            Request a new reset link
          </Link>
          <Link
            to="/signin"
            className="text-link inline-flex items-center justify-center text-sm font-medium hover:underline"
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
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setBusy(true)
    const result = await updatePassword(password)
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    showToast('Password updated')
    navigate('/', { replace: true })
  }

  return (
    <AuthShell
      testId="reset-password-page"
      title="Set a new password"
      subtitle="Choose a password for your Mewtube account"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <AuthInput
          id="reset-password"
          label="New password"
          type="password"
          value={password}
          onChange={setPassword}
          placeholder="At least 6 characters"
          autoComplete="new-password"
          testId="auth-password-input"
          autoFocus
        />
        <AuthInput
          id="reset-confirm-password"
          label="Confirm new password"
          type="password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Type your password again"
          autoComplete="new-password"
          testId="auth-confirm-password-input"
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
          {busy ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </AuthShell>
  )
}
