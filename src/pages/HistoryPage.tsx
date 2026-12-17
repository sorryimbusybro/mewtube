import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Clock, History as HistoryIcon, MoreVertical, Search, Trash2, X } from 'lucide-react'
import type { WatchHistoryItem } from '@/types'
import { repository } from '@/lib/data'
import { formatDuration, formatViews, timeAgo } from '@/lib/format'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { useClickOutside } from '@/hooks/useClickOutside'

/** Group a watched date into Today, Yesterday or a full date label. */
function historyGroupLabel(watchedAt: string): string {
  const date = new Date(watchedAt)
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfYesterday = new Date(startOfToday)
  startOfYesterday.setDate(startOfYesterday.getDate() - 1)
  if (date >= startOfToday) return 'Today'
  if (date >= startOfYesterday) return 'Yesterday'
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  })
}

function progressPercent(item: WatchHistoryItem): number {
  if (!item.video.duration_seconds || item.progress_seconds <= 0) return 0
  return Math.min(100, Math.round((item.progress_seconds / item.video.duration_seconds) * 100))
}

/** /history and /feed/history — watched videos with remove-one and clear-all. */
export function HistoryPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [items, setItems] = useState<WatchHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [menuId, setMenuId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const load = useCallback(async () => {
    if (!user) {
      setItems([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      setItems(await repository.listWatchHistory(user.id, 100))
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void load()
  }, [load])

  useClickOutside(menuRef, () => setMenuId(null), menuId !== null)

  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (terms.length === 0) return items
    return items.filter((item) => {
      const haystack = `${item.video.title} ${item.video.channel.name}`.toLowerCase()
      return terms.every((term) => haystack.includes(term))
    })
  }, [items, query])

  const groups = useMemo(() => {
    const map = new Map<string, WatchHistoryItem[]>()
    for (const item of filtered) {
      const label = historyGroupLabel(item.watched_at)
      const group = map.get(label) ?? []
      group.push(item)
      map.set(label, group)
    }
    return [...map.entries()]
  }, [filtered])

  const removeOne = async (videoId: string) => {
    if (!user) return
    const previous = items
    setItems((list) => list.filter((item) => item.video_id !== videoId))
    setMenuId(null)
    try {
      await repository.removeWatchHistoryEntry(user.id, videoId)
      showToast('Removed from watch history')
    } catch {
      setItems(previous)
      showToast('Could not remove the video')
    }
  }

  const saveForLater = async (videoId: string) => {
    if (!user) {
      showToast('Sign in to save videos to Watch later')
      return
    }
    setMenuId(null)
    try {
      await repository.toggleWatchLater(user.id, videoId)
      showToast('Saved to Watch later')
    } catch {
      showToast('Could not save the video')
    }
  }

  const clearAll = async () => {
    if (!user) return
    if (!window.confirm('Clear all watch history?')) return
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
          action={
            <Link
              to="/signin?next=%2Fhistory"
              className="text-link border-link hover:bg-link/10 inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium"
            >
              Sign in
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div data-testid="history-page" className="mx-auto flex w-full max-w-[1600px] gap-6 px-3 py-4 pb-12 sm:px-6">
      {/* Desktop "You > History" sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <nav aria-label="History navigation" className="sticky top-20">
          <p className="text-text-secondary mb-3 text-sm font-medium">You &gt; History</p>
          <label className="relative block">
            <span className="sr-only">Search watch history</span>
            <Search
              size={16}
              aria-hidden="true"
              className="text-text-secondary absolute top-1/2 left-3 -translate-y-1/2"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search watch history"
              data-testid="history-search"
              className="bg-search border-search-border text-text placeholder:text-text-secondary h-9 w-full rounded-full border pl-9 pr-3 text-sm outline-none focus:border-link"
            />
          </label>
          <div className="mt-4 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => navigate('/feed/you?tab=history')}
              className="text-text hover:bg-hover flex h-9 items-center gap-2 rounded-lg px-2 text-sm font-medium"
            >
              <HistoryIcon size={18} aria-hidden="true" />
              Manage all history
            </button>
            <button
              type="button"
              onClick={() => void clearAll()}
              disabled={busy || items.length === 0}
              data-testid="history-clear-all"
              className="text-text hover:bg-hover flex h-9 items-center gap-2 rounded-lg px-2 text-sm font-medium disabled:opacity-50"
            >
              <Trash2 size={18} aria-hidden="true" />
              Clear all watch history
            </button>
          </div>
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-text text-2xl font-bold">Watch history</h1>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search watch history"
              aria-label="Search watch history"
              data-testid="history-search-mobile"
              className="bg-search border-search-border text-text placeholder:text-text-secondary h-9 min-w-0 flex-1 rounded-full border px-3 text-sm outline-none focus:border-link sm:hidden"
            />
            <button
              type="button"
              onClick={() => void clearAll()}
              disabled={busy || items.length === 0}
              data-testid="history-clear-all-mobile"
              className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium disabled:opacity-50 sm:hidden"
            >
              <Trash2 size={16} aria-hidden="true" />
              Clear all
            </button>
          </div>
        </div>

        {loading ? (
          <div className="mt-5 flex flex-col gap-4" aria-busy="true">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="flex gap-3" aria-hidden="true">
                <div className="skeleton aspect-video w-full max-w-[360px] shrink-0 rounded-xl sm:w-[320px]" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="skeleton h-4 w-3/4 rounded" />
                  <div className="skeleton h-3 w-1/2 rounded" />
                  <div className="skeleton h-3 w-1/3 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={<HistoryIcon size={40} strokeWidth={1.5} aria-hidden="true" />}
              title={items.length === 0 ? 'Your history is empty' : 'No matching videos'}
              description={
                items.length === 0
                  ? 'Videos you watch will show up here.'
                  : 'Try a different search term.'
              }
              action={
                <Link
                  to="/"
                  className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
                >
                  Browse videos
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-6">
            {groups.map(([label, groupItems]) => (
              <section key={label} aria-label={label}>
                <h2 className="text-text mb-3 text-base font-medium">{label}</h2>
                <div className="flex flex-col gap-4">
                  {groupItems.map((item) => {
                    const percent = progressPercent(item)
                    return (
                      <article
                        key={item.video_id}
                        data-testid="history-item"
                        className="group grid grid-cols-1 gap-3 sm:grid-cols-[360px_minmax(0,1fr)] sm:gap-4"
                      >
                        <Link
                          to={`/watch?v=${encodeURIComponent(item.video_id)}`}
                          className="bg-chip relative aspect-video w-full shrink-0 overflow-hidden rounded-xl sm:w-[360px]"
                        >
                          <img
                            src={item.video.thumbnail_url}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 text-[10px] leading-4 text-white tabular-nums">
                            {formatDuration(item.video.duration_seconds)}
                          </span>
                          {percent > 0 && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-x-0 bottom-0 h-1 bg-white/30"
                            >
                              <span
                                className="block h-full bg-accent"
                                style={{ width: `${percent}%` }}
                              />
                            </span>
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start gap-2">
                            <Link
                              to={`/watch?v=${encodeURIComponent(item.video_id)}`}
                              className="text-text line-clamp-2 min-w-0 flex-1 text-base font-medium leading-6 sm:text-lg"
                            >
                              {item.video.title}
                            </Link>
                            <div ref={menuId === item.video_id ? menuRef : null} className="relative shrink-0">
                              <button
                                type="button"
                                aria-label={`More actions for ${item.video.title}`}
                                data-testid="history-menu-button"
                                onClick={(event: MouseEvent) => {
                                  event.preventDefault()
                                  event.stopPropagation()
                                  setMenuId((current) =>
                                    current === item.video_id ? null : item.video_id,
                                  )
                                }}
                                className="text-text hover:bg-hover inline-flex size-8 items-center justify-center rounded-full"
                              >
                                <MoreVertical size={18} aria-hidden="true" />
                              </button>
                              {menuId === item.video_id && (
                                <div
                                  role="menu"
                                  data-testid="history-menu"
                                  className="bg-menu shadow-menu animate-pop-in absolute top-9 right-0 z-[60] w-56 rounded-xl py-1.5"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    data-testid="history-remove"
                                    onClick={() => void removeOne(item.video_id)}
                                    className="text-text hover:bg-menu-hover flex h-9 w-full items-center gap-3 px-4 text-left text-sm"
                                  >
                                    <X size={18} aria-hidden="true" />
                                    Remove from watch history
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    data-testid="history-save-later"
                                    onClick={() => void saveForLater(item.video_id)}
                                    className="text-text hover:bg-menu-hover flex h-9 w-full items-center gap-3 px-4 text-left text-sm"
                                  >
                                    <Clock size={18} aria-hidden="true" />
                                    Save to Watch later
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                          <Link
                            to={`/channel/${encodeURIComponent(item.video.channel_id)}`}
                            className="text-text-secondary hover:text-text mt-1 block text-sm"
                          >
                            {item.video.channel.name}
                          </Link>
                          <p className="text-text-secondary mt-0.5 text-sm">
                            {formatViews(item.video.views_count)} • Watched {timeAgo(item.watched_at)}
                          </p>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
