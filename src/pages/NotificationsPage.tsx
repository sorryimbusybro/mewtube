import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import type { NotificationItem } from '@/types'
import { repository } from '@/lib/data'
import { timeAgo } from '@/lib/format'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { notifyNotificationsChanged } from '@/features/notifications/events'

/** /notifications — upload alerts, comment likes and video likes. */
export function NotificationsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!user) {
      setItems([])
      setLoading(false)
      return
    }
    try {
      setItems(await repository.listNotifications(user.id))
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void load()
  }, [load])

  const markAllRead = async () => {
    if (!user) return
    setBusy(true)
    try {
      await repository.markAllNotificationsRead(user.id)
      setItems((list) => list.map((n) => ({ ...n, read: true })))
      notifyNotificationsChanged()
      showToast('All notifications marked as read')
    } catch {
      showToast('Could not update notifications')
    } finally {
      setBusy(false)
    }
  }

  if (!user) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<Bell size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Sign in to see notifications"
          description="Get updates when channels you follow post new videos."
        />
      </div>
    )
  }

  const unread = items.filter((n) => !n.read).length

  return (
    <div data-testid="notifications-page" className="mx-auto w-full max-w-3xl px-3 py-4 pb-12 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-text text-2xl font-bold">Notifications</h1>
        <button
          type="button"
          onClick={() => void markAllRead()}
          disabled={busy || unread === 0}
          data-testid="notifications-mark-all"
          className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium disabled:opacity-50"
        >
          <CheckCheck size={18} aria-hidden="true" />
          Mark all as read
        </button>
      </div>
      <p className="text-text-secondary mt-1 text-sm">
        {unread === 0 ? 'You are all caught up.' : `${unread} unread ${unread === 1 ? 'notification' : 'notifications'}`}
      </p>

      <div className="mt-5 flex flex-col gap-1">
        {loading ? (
          Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex items-center gap-3 p-3" aria-hidden="true">
              <div className="skeleton size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/3 rounded" />
                <div className="skeleton h-3 w-1/2 rounded" />
              </div>
            </div>
          ))
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Bell size={40} strokeWidth={1.5} aria-hidden="true" />}
            title="No notifications yet"
            description="Subscribe to channels and your updates will appear here."
          />
        ) : (
          items.map((item) => (
            <Link
              key={item.id}
              to={item.link}
              data-testid="notification-item"
              data-read={item.read ? 'true' : 'false'}
              onClick={() => {
                if (!item.read) {
                  setItems((list) => list.map((n) => (n.id === item.id ? { ...n, read: true } : n)))
                }
              }}
              className={`hover:bg-hover flex items-start gap-3 rounded-xl p-3 transition-colors ${
                item.read ? '' : 'bg-chip/60'
              }`}
            >
              <span className="relative mt-0.5 shrink-0">
                <span className="bg-chip flex size-10 items-center justify-center overflow-hidden rounded-full">
                  {item.thumbnail_url ? (
                    <img src={item.thumbnail_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Bell size={18} aria-hidden="true" />
                  )}
                </span>
                {!item.read && (
                  <span
                    aria-label="Unread"
                    className="bg-link absolute -top-0.5 -right-0.5 size-2.5 rounded-full"
                  />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`text-text block text-sm ${item.read ? '' : 'font-semibold'}`}>
                  {item.title}
                </span>
                {item.body && (
                  <span className="text-text-secondary mt-0.5 line-clamp-2 block text-sm">{item.body}</span>
                )}
                <span className="text-text-secondary mt-1 block text-xs">
                  {item.channel_name ? `${item.channel_name} · ` : ''}
                  {timeAgo(item.created_at)}
                </span>
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
