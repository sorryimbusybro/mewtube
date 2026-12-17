import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Clock, History as HistoryIcon, ListVideo, Settings, ThumbsUp, UserRound, Video } from 'lucide-react'
import type { Channel, PlaylistSummary, VideoWithChannel, WatchHistoryItem } from '@/types'
import { repository } from '@/lib/data'
import { formatDuration, formatViews, timeAgo } from '@/lib/format'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { VideoGrid } from '@/components/video/VideoGrid'
import { useAuth } from '@/features/auth/auth-context'

type YouTab = 'history' | 'playlists' | 'liked' | 'watch-later' | 'your-videos'

const TABS: { id: YouTab; label: string; icon: typeof HistoryIcon }[] = [
  { id: 'history', label: 'History', icon: HistoryIcon },
  { id: 'playlists', label: 'Playlists', icon: ListVideo },
  { id: 'liked', label: 'Liked videos', icon: ThumbsUp },
  { id: 'watch-later', label: 'Watch later', icon: Clock },
  { id: 'your-videos', label: 'Your videos', icon: Video },
]

/** /feed/you and /you — profile header plus History, Playlists, Liked, Watch later and Your videos. */
export function YouPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab') as YouTab | null
  const tab: YouTab = TABS.some((t) => t.id === tabParam) ? (tabParam as YouTab) : 'history'

  const [channel, setChannel] = useState<Channel | null>(null)
  const [history, setHistory] = useState<WatchHistoryItem[]>([])
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([])
  const [liked, setLiked] = useState<VideoWithChannel[]>([])
  const [watchLater, setWatchLater] = useState<VideoWithChannel[]>([])
  const [yourVideos, setYourVideos] = useState<VideoWithChannel[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [ch, hist, pls, lk, wl] = await Promise.all([
        repository.ensureUserChannel(user.id, user.display_name),
        repository.listWatchHistory(user.id, 100),
        repository.listPlaylists(user.id),
        repository.listLikedVideos(user.id),
        repository.listWatchLater(user.id),
      ])
      const own = await repository.listVideos({
        channelId: ch.id,
        includeAll: true,
        limit: 100,
        sort: 'newest',
      } as Parameters<typeof repository.listVideos>[0])
      setChannel(ch)
      setHistory(hist)
      setPlaylists(pls)
      setLiked(lk)
      setWatchLater(wl)
      setYourVideos(own)
    } catch {
      // Leave empty states in place on error.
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
          icon={<UserRound size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Sign in to see your page"
          description="Your history, playlists, liked videos and uploads live here."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                to="/signin?next=%2Ffeed%2Fyou"
                className="text-link border-link hover:bg-link/10 inline-flex h-10 items-center rounded-full border px-5 text-sm font-medium"
              >
                Sign in
              </Link>
              <Link
                to="/signup?next=%2Ffeed%2Fyou"
                className="bg-chip hover:bg-chip-hover text-text inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
              >
                Create account
              </Link>
            </div>
          }
        />
      </div>
    )
  }

  const handle = channel?.handle ?? `@${user.email.split('@')[0] || 'you'}`

  const selectTab = (next: YouTab) => {
    if (next === 'history') setSearchParams({})
    else setSearchParams({ tab: next })
  }

  return (
    <div data-testid="you-page" className="mx-auto w-full max-w-[1600px] px-3 py-5 pb-12 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar src={user.avatar_url} name={user.display_name} size={96} />
        <div className="min-w-0">
          <h1 className="text-text text-2xl font-bold sm:text-3xl">{user.display_name}</h1>
          <p className="text-text-secondary mt-1 text-sm">
            <span data-testid="you-handle">{handle}</span> · {user.email}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
            {channel && (
              <Link
                to={`/channel/${encodeURIComponent(channel.id)}`}
                className="text-link inline-block text-sm font-medium hover:underline"
              >
                View your channel
              </Link>
            )}
            <Link
              to="/settings"
              data-testid="you-settings-link"
              className="text-link inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
            >
              <Settings size={15} aria-hidden="true" />
              Settings
            </Link>
          </div>
        </div>
      </div>

      <div className="border-divider no-scrollbar mt-5 flex gap-2 overflow-x-auto border-b pb-2" role="tablist">
        {TABS.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              data-testid={`you-tab-${item.id}`}
              onClick={() => selectTab(item.id)}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium ${
                tab === item.id ? 'bg-chip-active text-chip-active-text' : 'bg-chip hover:bg-chip-hover text-text'
              }`}
            >
              <Icon size={16} aria-hidden="true" />
              {item.label}
            </button>
          )
        })}
      </div>

      <div className="pt-5">
        {tab === 'history' && (
          <div data-testid="you-history">
            {loading ? (
              <div className="skeleton h-32 rounded-xl" />
            ) : history.length === 0 ? (
              <EmptyState
                icon={<HistoryIcon size={40} strokeWidth={1.5} aria-hidden="true" />}
                title="Nothing watched yet"
                description="Watch a video and it will show up here."
              />
            ) : (
              <>
                <ul className="flex flex-col divide-y divide-divider">
                  {history.slice(0, 8).map((item) => (
                    <li key={item.video_id}>
                      <Link
                        to={`/watch?v=${encodeURIComponent(item.video_id)}`}
                        className="hover:bg-hover flex gap-3 rounded-lg p-2"
                      >
                        <span className="bg-chip relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg sm:w-40">
                          <img src={item.video.thumbnail_url} alt="" className="h-full w-full object-cover" />
                          <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 text-[10px] leading-4 text-white tabular-nums">
                            {formatDuration(item.video.duration_seconds)}
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="text-text line-clamp-2 block text-sm font-medium sm:text-base">
                            {item.video.title}
                          </span>
                          <span className="text-text-secondary mt-1 block text-xs">{item.video.channel.name}</span>
                          <span className="text-text-secondary block text-xs">
                            {formatViews(item.video.views_count)} · Watched {timeAgo(item.watched_at)}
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
        )}

        {tab === 'playlists' && (
          <div data-testid="you-playlists">
            {loading ? (
              <div className="skeleton h-24 rounded-xl" />
            ) : playlists.length === 0 ? (
              <EmptyState
                icon={<ListVideo size={40} strokeWidth={1.5} aria-hidden="true" />}
                title="No playlists yet"
                description="Create a playlist on the Playlists page."
                action={
                  <Link
                    to="/playlists"
                    className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
                  >
                    Go to Playlists
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {playlists.map((playlist) => (
                  <Link
                    key={playlist.id}
                    to={`/playlist?list=${encodeURIComponent(playlist.id)}`}
                    className="border-border hover:bg-hover flex items-center justify-between gap-3 rounded-xl border p-3"
                  >
                    <span className="min-w-0">
                      <span className="text-text block truncate text-sm font-medium">{playlist.title}</span>
                      <span className="text-text-secondary block text-xs capitalize">
                        {playlist.item_count} {playlist.item_count === 1 ? 'video' : 'videos'} · {playlist.visibility}
                      </span>
                    </span>
                    <span className="text-text-secondary text-xs">Open</span>
                  </Link>
                ))}
              </div>
            )}
            <Link to="/playlists" className="text-link mt-3 inline-block text-sm font-medium hover:underline">
              Manage playlists
            </Link>
          </div>
        )}

        {tab === 'liked' && (
          <div data-testid="you-liked">
            <VideoGrid
              videos={liked}
              loading={loading}
              skeletonCount={4}
              emptyTitle="No liked videos yet"
              emptyDescription="Videos you like will show up here."
            />
          </div>
        )}

        {tab === 'watch-later' && (
          <div data-testid="you-watch-later">
            <VideoGrid
              videos={watchLater}
              loading={loading}
              skeletonCount={4}
              emptyTitle="Nothing saved for later"
              emptyDescription="Use Save on any video to add it to Watch later."
            />
          </div>
        )}

        {tab === 'your-videos' && (
          <div data-testid="you-your-videos">
            <VideoGrid
              videos={yourVideos}
              loading={loading}
              skeletonCount={4}
              emptyTitle="You have not uploaded any videos"
              emptyDescription="Use Create to publish your first video."
              emptyAction={
                <Link
                  to="/upload"
                  className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
                >
                  Create a video
                </Link>
              }
            />
          </div>
        )}
      </div>
    </div>
  )
}
