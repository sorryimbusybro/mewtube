import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, History as HistoryIcon, Library, ListVideo, ThumbsUp } from 'lucide-react'
import type { PlaylistSummary, WatchHistoryItem } from '@/types'
import { repository } from '@/lib/data'
import { formatDuration, formatViews, timeAgo } from '@/lib/format'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuth } from '@/features/auth/auth-context'

/** /library — shortcuts to History, Playlists, Watch later and Liked videos. */
export function LibraryPage() {
  const { user } = useAuth()
  const [history, setHistory] = useState<WatchHistoryItem[]>([])
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([])
  const [watchLaterCount, setWatchLaterCount] = useState(0)
  const [likedCount, setLikedCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }
    try {
      const [hist, pls, wl, liked] = await Promise.all([
        repository.listWatchHistory(user.id, 6),
        repository.listPlaylists(user.id),
        repository.listWatchLater(user.id),
        repository.listLikedVideos(user.id),
      ])
      setHistory(hist)
      setPlaylists(pls)
      setWatchLaterCount(wl.length)
      setLikedCount(liked.length)
    } catch {
      // Keep empty states.
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void load()
  }, [load])

  if (!user) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<Library size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Sign in to see your library"
          description="Your history, playlists, Watch later and liked videos live here."
        />
      </div>
    )
  }

  const cards = [
    { to: '/history', label: 'History', icon: HistoryIcon, sub: `${history.length ? 'Recent videos' : 'No videos yet'}` },
    { to: '/playlists', label: 'Playlists', icon: ListVideo, sub: `${playlists.length} ${playlists.length === 1 ? 'playlist' : 'playlists'}` },
    { to: '/playlist?list=WL', label: 'Watch later', icon: Clock, sub: `${watchLaterCount} ${watchLaterCount === 1 ? 'video' : 'videos'}` },
    { to: '/playlist?list=LL', label: 'Liked videos', icon: ThumbsUp, sub: `${likedCount} ${likedCount === 1 ? 'video' : 'videos'}` },
  ]

  return (
    <div data-testid="library-page" className="mx-auto w-full max-w-4xl px-3 py-4 pb-12 sm:px-6">
      <h1 className="text-text text-2xl font-bold">Library</h1>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <Link
              key={card.to}
              to={card.to}
              data-testid={`library-${card.label.toLowerCase().replace(/\s+/g, '-')}`}
              className="border-border hover:bg-hover flex flex-col gap-2 rounded-xl border p-3"
            >
              <Icon size={22} aria-hidden="true" />
              <span className="text-text text-sm font-medium">{card.label}</span>
              <span className="text-text-secondary text-xs">{card.sub}</span>
            </Link>
          )
        })}
      </div>

      <h2 className="text-text mt-8 mb-3 text-lg font-bold">Recent history</h2>
      {loading ? (
        <div className="skeleton h-24 rounded-xl" />
      ) : history.length === 0 ? (
        <p className="text-text-secondary text-sm">Videos you watch will show up here.</p>
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-divider">
            {history.map((item) => (
              <li key={item.video_id}>
                <Link
                  to={`/watch?v=${encodeURIComponent(item.video_id)}`}
                  className="hover:bg-hover flex gap-3 rounded-lg p-2"
                >
                  <span className="bg-chip relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg sm:w-36">
                    <img src={item.video.thumbnail_url} alt="" className="h-full w-full object-cover" />
                    <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 text-[10px] leading-4 text-white tabular-nums">
                      {formatDuration(item.video.duration_seconds)}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-text line-clamp-2 block text-sm font-medium">{item.video.title}</span>
                    <span className="text-text-secondary mt-1 block text-xs">{item.video.channel.name}</span>
                    <span className="text-text-secondary block text-xs">
                      {formatViews(item.video.views_count)} · {timeAgo(item.watched_at)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/history" className="text-link mt-3 inline-block text-sm font-medium hover:underline">
            See all history
          </Link>
        </>
      )}
    </div>
  )
}
