import { appConfig } from '@/lib/config'
import { DemoRepository } from './demoRepository'
import { SupabaseRepository } from './supabaseRepository'
import type { AppRepository } from './repository'

/**
 * The one repository the whole app talks to.
 * Demo mode (default) -> DemoRepository. With Supabase env vars -> SupabaseRepository.
 */
export const repository: AppRepository =
  appConfig.mode === 'supabase' ? new SupabaseRepository() : new DemoRepository()

export type { AppRepository } from './repository'
export { clearDemoState } from './localStore'
