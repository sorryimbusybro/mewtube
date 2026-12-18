import { createContext, useContext } from 'react'
import type { AppMode, AuthUser } from '@/types'

export interface AuthResult {
  error: string | null
  /** Supabase mode only: true when the user must confirm their email first. */
  needsEmailConfirmation?: boolean
}

export interface UpdateProfileInput {
  displayName?: string
  avatarUrl?: string
}

export interface AuthContextValue {
  user: AuthUser | null
  /** True while the Supabase session is being restored on first load. */
  initializing: boolean
  mode: AppMode
  isDemo: boolean
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string, displayName?: string) => Promise<AuthResult>
  /** Demo mode only: sign in as the bundled demo viewer. */
  signInDemo: () => Promise<void>
  signOut: () => Promise<void>
  /** Update the signed-in user's display name and/or avatar URL. */
  updateProfile: (input: UpdateProfileInput) => Promise<AuthResult>
  /** Supabase mode only: send the sign-up confirmation email again. */
  resendConfirmation: (email: string) => Promise<AuthResult>
  /** Supabase mode only: email a password reset link. */
  resetPassword: (email: string) => Promise<AuthResult>
  /** Supabase mode only: set a new password from a recovery session. */
  updatePassword: (password: string) => Promise<AuthResult>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
