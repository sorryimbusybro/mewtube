import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { History as HistoryIcon, Trash2, X } from 'lucide-react'
import type { WatchHistoryItem } from '@/types'
import { repository } from '@/lib/data'
import { formatDuration, formatViews, timeAgo } from '@/lib/format'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'

/** /history — watched videos with remove-one and clear-all. */
export function HistoryPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [items, setItems] = useState<WatchHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!user) {
      setItems([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      setItems(await repository.listWatchHistory(user.id))
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void load()
  }, [load])

  const removeOne = async (videoId: string) => {
    if (!user) return
    const previous = items
    setItems((list) => list.filter((item) => item.video_id !== videoId))
    try {
      await repository.removeWatchHistoryEntry(user.id, videoId)
      showToast('Removed from history')
    } catch {
      setItems(previous)
      showToast('Could not remove the video')
    }
  }

  const clearAll = async () => {
    if (!user) return
    setBusy(true)
    try {
      await repository.clearWatchHistory(user.id)
      setItems([])
      showToast('Watch history cleared')
    } catch {
      showToast('Could not clear history')
    } finally {
      setBusy(false)
    }
  }

  if (!user) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<HistoryIcon size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Keep track of what you watch"
          description="Sign in to see your watch history. Videos you watch will appear here."
        />
      </div>
    )
  }

  return (
    <div data-testid="history-page" className="mx-auto w-full max-w-4xl px-3 py-4 pb-12 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-text text-2xl font-bold">Watch history</h1>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => void clearAll()}
            disabled={busy}
            data-testid="history-clear-all"
            className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium disabled:opacity-60"
          >
            <Trash2 size={16} aria-hidden="true" />
            Clear all history
          </button>
        )}
      </div>

      <div className="mt-5 flex flex-col divide-y divide-divider">
        {loading ? (
          Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex gap-3 py-3" aria-hidden="true">
              <div className="skeleton aspect-video w-40 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2 py-1">
                <div className="skeleton h-4 w-3/4 rounded" />
                <div className="skeleton h-3 w-1/2 rounded" />
              </div>
            </div>
          ))
        ) : items.length === 0 ? (
          <EmptyState
            icon={<HistoryIcon size={40} strokeWidth={1.5} aria-hidden="true" />}
            title="Your history is empty"
            description="Videos you watch will show up here."
            action={
              <Link
                to="/"
                className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
              >
                Browse videos
              </Link>
            }
          />
        ) : (
          items.map((item) => (
            <div key={item.video_id} data-testid="history-item" className="flex items-start gap-3 py-3">
              <Link
                to={`/watch?v=${encodeURIComponent(item.video_id)}`}
                className="bg-chip relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg sm:w-40"
              >
                <img
                  src={item.video.thumbnail_url}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 text-[10px] leading-4 text-white tabular-nums">
                  {formatDuration(item.video.duration_seconds)}
                </span>
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/watch?v=${encodeURIComponent(item.video_id)}`}
                  className="text-text line-clamp-2 text-sm leading-5 font-medium sm:text-base"
                >
                  {item.video.title}
                </Link>
                <p className="text-text-secondary mt-1 text-xs sm:text-sm">{item.video.channel.name}</p>
                <p className="text-text-secondary text-xs sm:text-sm">
                  {formatViews(item.video.views_count)} · Watched {timeAgo(item.watched_at)}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${item.video.title} from history`}
                data-testid="history-remove"
                onClick={() => void removeOne(item.video_id)}
                className="text-text hover:bg-hover inline-flex size-8 shrink-0 items-center justify-center rounded-full"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
