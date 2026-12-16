import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { appConfig } from '@/lib/config'

/**
 * The shared Supabase client.
 *
 * It is `null` in demo mode (no env vars). Code that needs Supabase must use
 * `getSupabaseClient()` or the `SupabaseRepository`, never a bare `supabase!`.
 */
export const supabase: SupabaseClient | null =
  appConfig.mode === 'supabase'
    ? createClient(appConfig.supabaseUrl, appConfig.supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null

export function getSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.')
  }
  return supabase
}
