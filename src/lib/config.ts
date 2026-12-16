import type { AppMode } from '@/types'

function readEnv(value: string | undefined): string {
  return (value ?? '').trim()
}

const supabaseUrl = readEnv(import.meta.env.VITE_SUPABASE_URL)
const supabaseAnonKey = readEnv(import.meta.env.VITE_SUPABASE_ANON_KEY)

/** True when both Supabase env vars are present and look usable. */
export function isSupabaseConfigured(): boolean {
  return supabaseUrl.startsWith('https://') && supabaseAnonKey.length > 20
}

export const appConfig = {
  appName: 'Mewtube',
  mode: (isSupabaseConfigured() ? 'supabase' : 'demo') as AppMode,
  supabaseUrl,
  supabaseAnonKey,
} as const

export const isDemoMode = appConfig.mode === 'demo'
