import { readStore, writeStore } from '@/lib/data/localStore'

/** Default playback speed for the watch page player. Stored in this browser. */
const PLAYBACK_RATE_KEY = 'ui:playbackRate'
/** Notification preferences. Stored in this browser. */
const NOTIFICATIONS_KEY = 'ui:notifications'

export const PLAYBACK_SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const

export interface NotificationPrefs {
  /** New uploads from channels you subscribe to. */
  subscriptions: boolean
  /** Likes and replies on your comments. */
  comments: boolean
  /** Email updates (Supabase mode only; no email is sent by Mewtube itself). */
  email: boolean
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  subscriptions: true,
  comments: true,
  email: false,
}

export function getDefaultPlaybackRate(): number {
  const value = Number(readStore<number>(PLAYBACK_RATE_KEY, 1))
  return (PLAYBACK_SPEED_OPTIONS as readonly number[]).includes(value) ? value : 1
}

export function setDefaultPlaybackRate(value: number): void {
  writeStore(PLAYBACK_RATE_KEY, value)
}

export function getNotificationPrefs(): NotificationPrefs {
  return { ...DEFAULT_NOTIFICATION_PREFS, ...readStore<Partial<NotificationPrefs>>(NOTIFICATIONS_KEY, {}) }
}

export function setNotificationPrefs(next: NotificationPrefs): void {
  writeStore(NOTIFICATIONS_KEY, next)
}
