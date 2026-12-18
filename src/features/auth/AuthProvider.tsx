import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import type { AuthUser } from '@/types'
import { appConfig } from '@/lib/config'
import { supabase } from '@/lib/supabase/client'
import { readStore, removeStore, writeStore } from '@/lib/data/localStore'
import { DEMO_USER } from '@/data/demo'
import { AuthContext, type AuthContextValue, type AuthResult } from './auth-context'

const DEMO_SESSION_KEY = 'demo:session'

function mapSupabaseUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>
  const email = user.email ?? ''
  const displayName =
    (typeof meta.display_name === 'string' && meta.display_name) ||
    (typeof meta.full_name === 'string' && meta.full_name) ||
    email.split('@')[0] ||
    'Mewtube user'
  const avatarUrl =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    `https://picsum.photos/seed/mewtube-avatar-${encodeURIComponent(user.id)}/128/128`
  return { id: user.id, email, display_name: displayName, avatar_url: avatarUrl, isDemo: false }
}

function demoUserForEmail(email: string): AuthUser {
  const clean = email.trim().toLowerCase()
  if (!clean || clean === DEMO_USER.email) return DEMO_USER
  const local = clean.split('@')[0] || 'viewer'
  const displayName = local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim()
  return {
    id: `demo-${clean}`,
    email: clean,
    display_name: displayName || 'Demo Viewer',
    avatar_url: `https://picsum.photos/seed/mewtube-avatar-${encodeURIComponent(clean)}/128/128`,
    isDemo: true,
  }
}

/**
 * Auth for both modes.
 *  - Demo mode: a fake local session stored in localStorage (`mewtube:demo:session`).
 *  - Supabase mode: real auth with a session listener (sign up, sign in, sign out).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const isDemo = appConfig.mode === 'demo'
  const [user, setUser] = useState<AuthUser | null>(() =>
    isDemo ? readStore<AuthUser | null>(DEMO_SESSION_KEY, null) : null,
  )
  const [initializing, setInitializing] = useState(!isDemo)

  useEffect(() => {
    if (isDemo || !supabase) return
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setUser(mapSupabaseUser(data.session?.user))
      setInitializing(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(mapSupabaseUser(session?.user))
      setInitializing(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [isDemo])

  const persistDemoUser = useCallback((next: AuthUser | null) => {
    if (next) writeStore(DEMO_SESSION_KEY, next)
    else removeStore(DEMO_SESSION_KEY)
    setUser(next)
  }, [])

  const signIn = useCallback<AuthContextValue['signIn']>(
    async (email, password): Promise<AuthResult> => {
      if (isDemo) {
        if (!email.trim()) return { error: 'Enter an email address.' }
        persistDemoUser(demoUserForEmail(email))
        return { error: null }
      }
      if (!supabase) return { error: 'Supabase is not configured.' }
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      return { error: error?.message ?? null }
    },
    [isDemo, persistDemoUser],
  )

  const signUp = useCallback<AuthContextValue['signUp']>(
    async (email, password, displayName): Promise<AuthResult> => {
      if (isDemo) {
        if (!email.trim()) return { error: 'Enter an email address.' }
        const base = demoUserForEmail(email)
        const next = displayName?.trim() ? { ...base, display_name: displayName.trim() } : base
        persistDemoUser(next)
        return { error: null }
      }
      if (!supabase) return { error: 'Supabase is not configured.' }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { display_name: displayName?.trim() || email.split('@')[0] },
          emailRedirectTo:
            typeof window !== 'undefined'
              ? `${window.location.origin}${import.meta.env.BASE_URL}`
              : undefined,
        },
      })
      if (error) return { error: error.message }
      return { error: null, needsEmailConfirmation: !data.session }
    },
    [isDemo, persistDemoUser],
  )

  const signInDemo = useCallback(async () => {
    if (!isDemo) return
    persistDemoUser(DEMO_USER)
  }, [isDemo, persistDemoUser])

  const signOut = useCallback(async () => {
    if (isDemo) {
      persistDemoUser(null)
      return
    }
    if (supabase) await supabase.auth.signOut()
    setUser(null)
  }, [isDemo, persistDemoUser])

  const updateProfile = useCallback<AuthContextValue['updateProfile']>(
    async (input): Promise<AuthResult> => {
      if (!user) return { error: 'Sign in to update your profile.' }
      const displayName = input.displayName?.trim()
      const avatarUrl = input.avatarUrl?.trim()
      if (input.displayName !== undefined && !displayName) {
        return { error: 'Display name cannot be empty.' }
      }
      if (isDemo) {
        persistDemoUser({
          ...user,
          display_name: displayName || user.display_name,
          avatar_url: avatarUrl || user.avatar_url,
        })
        return { error: null }
      }
      if (!supabase) return { error: 'Supabase is not configured.' }
      const meta: Record<string, string> = {}
      if (displayName) meta.display_name = displayName
      if (avatarUrl) meta.avatar_url = avatarUrl
      if (Object.keys(meta).length === 0) return { error: null }
      const { error } = await supabase.auth.updateUser({ data: meta })
      if (error) return { error: error.message }
      // Keep the public profile row in sync when the profiles table exists.
      const row: Record<string, string> = { updated_at: new Date().toISOString() }
      if (displayName) row.display_name = displayName
      if (avatarUrl) row.avatar_url = avatarUrl
      await supabase.from('profiles').update(row).eq('id', user.id).then(
        () => undefined,
        () => undefined,
      )
      return { error: null }
    },
    [isDemo, persistDemoUser, user],
  )

  const resendConfirmation = useCallback<AuthContextValue['resendConfirmation']>(
    async (email): Promise<AuthResult> => {
      if (isDemo) return { error: 'Email confirmation is not used in demo mode.' }
      if (!supabase) return { error: 'Supabase is not configured.' }
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo:
            typeof window !== 'undefined'
              ? `${window.location.origin}${import.meta.env.BASE_URL}`
              : undefined,
        },
      })
      return { error: error?.message ?? null }
    },
    [isDemo],
  )

  const resetPassword = useCallback<AuthContextValue['resetPassword']>(
    async (email): Promise<AuthResult> => {
      if (isDemo) {
        return { error: 'Password reset by email needs Supabase. Use demo sign in instead.' }
      }
      if (!supabase) return { error: 'Supabase is not configured.' }
      const redirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}${import.meta.env.BASE_URL}reset-password`
          : undefined
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      })
      return { error: error?.message ?? null }
    },
    [isDemo],
  )

  const updatePassword = useCallback<AuthContextValue['updatePassword']>(
    async (password): Promise<AuthResult> => {
      if (isDemo) {
        return { error: 'Password reset needs Supabase. Use demo sign in instead.' }
      }
      if (!supabase) return { error: 'Supabase is not configured.' }
      const { error } = await supabase.auth.updateUser({ password })
      return { error: error?.message ?? null }
    },
    [isDemo],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initializing,
      mode: appConfig.mode,
      isDemo,
      signIn,
      signUp,
      signInDemo,
      signOut,
      updateProfile,
      resendConfirmation,
      resetPassword,
      updatePassword,
    }),
    [user, initializing, isDemo, signIn, signUp, signInDemo, signOut, updateProfile, resendConfirmation, resetPassword, updatePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
