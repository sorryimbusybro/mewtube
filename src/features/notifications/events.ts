/** Window event fired when notifications change so the header badge can refresh. */
export const NOTIFICATIONS_CHANGED_EVENT = 'mewtube:notifications-changed'

export function notifyNotificationsChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
}
