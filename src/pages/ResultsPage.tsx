import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Clapperboard, ListVideo, Search, SearchX, SlidersHorizontal, UsersRound, WifiOff, X } from 'lucide-react'
import type { Channel, PlaylistWithVideos, VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { formatCompactNumber, formatViews, timeAgo } from '@/lib/format'
import { matchesVideoQuery, sortVideoList, useVideoSearch } from '@/features/search'
import { getHiddenChannelIds, getHiddenVideoIds } from '@/features/videos/prefs'
import { useWatchProgress } from '@/features/videos/useWatchProgress'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { EmptyState } from '@/components/ui/EmptyState'
import { VideoRow, VideoRowSkeleton } from '@/components/video/VideoRow'
import { ChannelResultRow, ChannelRowSkeleton } from '@/components/video/ChannelResultRow'
import { PlaylistResultRow, PlaylistRowSkeleton } from '@/components/video/PlaylistResultRow'

type Filter =
  | 'all'
  | 'shorts'
  | 'unwatched'
  | 'videos'
  | 'recent'
  | 'live'
  | 'channels'
  | 'playlists'
type Sort = 'newest' | 'views'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'unwatched', label: 'Unwatched' },
  { id: 'videos', label: 'Videos' },
  { id: 'recent', label: 'Recently uploaded' },
  { id: 'live', label: 'Live' },
  { id: 'channels', label: 'Channels' },
  { id: 'playlists', label: 'Playlists' },
]

const SORTS: { id: Sort; label: string }[] = [
  { id: 'newest', label: 'Newest' },
  { id: 'views', label: 'Popular' },
]

const chipClass = (active: boolean) =>
  `h-8 shrink-0 rounded-lg px-3 text-sm leading-8 font-medium whitespace-nowrap transition-colors ${
    active ? 'bg-chip-active text-chip-active-text' : 'bg-chip text-text hover:bg-chip-hover'
  }`

function matchesPlaylistQuery(playlist: PlaylistWithVideos, query: string): boolean {
  const terms = query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (terms.length === 0) return true
  const haystack = `${playlist.title} ${playlist.description ?? ''}`.toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

function ShortResultCard({ short }: { short: VideoWithChannel }) {
  return (
    <Link
      to={`/shorts/${encodeURIComponent(short.id)}`}
      data-testid="short-result-card"
      data-video-id={short.id}
      className="group min-w-0"
    >
      <span className="bg-chip relative block aspect-[9/16] overflow-hidden rounded-xl">
        <img
          src={short.thumbnail_url}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover"
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20"
        />
      </span>
      <span className="text-text mt-2 line-clamp-2 block text-sm leading-5 font-medium">
        {short.title}
      </span>
      <span className="text-text-secondary mt-0.5 block text-xs leading-5">
        {formatViews(short.views_count)} • {timeAgo(short.published_at)}
      </span>
    </Link>
  )
}

function ShortResultSkeleton() {
  return (
    <div aria-hidden="true" className="min-w-0">
      <div className="skeleton aspect-[9/16] w-full rounded-xl" />
      <div className="skeleton mt-2 h-4 w-[94%] rounded" />
      <div className="skeleton mt-2 h-4 w-[60%] rounded" />
      <div className="skeleton mt-2 h-3.5 w-[45%] rounded" />
    </div>
  )
}

/** Search results page: /results?search_query=... */
export function ResultsPage() {
  const [searchParams] = useSearchParams()
  const query = (searchParams.get('search_query') ?? '').trim()
  const { user } = useAuth()
  const { showToast } = useToast()
  const userId = user?.id ?? null

  const {
    videos,
    loading: videosLoading,
    error: videosError,
    reload: reloadVideos,
  } = useVideoSearch(query)

  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('newest')
  const [reloadKey, setReloadKey] = useState(0)

  const [channels, setChannels] = useState<Channel[]>([])
  const [channelsLoading, setChannelsLoading] = useState(false)
  const [channelsError, setChannelsError] = useState<string | null>(null)

  const [shorts, setShorts] = useState<VideoWithChannel[]>([])
  const [shortsLoading, setShortsLoading] = useState(false)
  const [shortsError, setShortsError] = useState<string | null>(null)

  const [playlists, setPlaylists] = useState<PlaylistWithVideos[]>([])
  const [playlistsLoading, setPlaylistsLoading] = useState(false)
  const [playlistsError, setPlaylistsError] = useState<string | null>(null)

  const [subscribedIds, setSubscribedIds] = useState<Set<string>>(() => new Set())
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => getHiddenVideoIds())
  const [hiddenChannels, setHiddenChannels] = useState<string[]>(() => getHiddenChannelIds())
  const progress = useWatchProgress()

  type UploadDateFilter = 'any' | 'hour' | 'today' | 'week' | 'month' | 'year'
  type TypeFilter = 'all' | 'video' | 'channel' | 'playlist'
  type DurationFilter = 'any' | 'short' | 'medium' | 'long'
  interface SearchFilters {
    uploadDate: UploadDateFilter
    type: TypeFilter
    duration: DurationFilter
    liveOnly: boolean
  }
  const defaultFilters: SearchFilters = {
    uploadDate: 'any',
    type: 'all',
    duration: 'any',
    liveOnly: false,
  }
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [draftFilters, setDraftFilters] = useState<SearchFilters>(defaultFilters)
  const [appliedFilters, setAppliedFilters] = useState<SearchFilters>(defaultFilters)

  // A new query starts on All + Newest.
  useEffect(() => {
    setFilter('all')
    setSort('newest')
  }, [query])

  // Channels + Shorts for this query.
  useEffect(() => {
    if (!query) {
      setChannels([])
      setShorts([])
      setChannelsLoading(false)
      setShortsLoading(false)
      setChannelsError(null)
      setShortsError(null)
      return
    }
    let cancelled = false
    setChannelsLoading(true)
    setShortsLoading(true)
    setChannelsError(null)
    setShortsError(null)

    repository
      .listChannels(query)
      .then((list) => {
        if (cancelled) return
        setChannels(list)
        setChannelsLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setChannels([])
        setChannelsLoading(false)
        setChannelsError('Could not load channels. Check your connection and try again.')
      })

    repository
      .listShorts(100)
      .then((list) => {
        if (cancelled) return
        setShorts(list.filter((short) => matchesVideoQuery(short, query)))
        setShortsLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setShorts([])
        setShortsLoading(false)
        setShortsError('Could not load Shorts. Check your connection and try again.')
      })

    return () => {
      cancelled = true
    }
  }, [query, reloadKey])

  // Playlists (Watch later, Liked videos and the user's own playlists) that match the query.
  useEffect(() => {
    if (!query || !userId) {
      setPlaylists([])
      setPlaylistsLoading(false)
      setPlaylistsError(null)
      return
    }
    let cancelled = false
    setPlaylistsLoading(true)
    setPlaylistsError(null)

    const load = async () => {
      const [custom, watchLater, liked] = await Promise.all([
        repository.listPlaylists(userId),
        repository.getPlaylist('WL'),
        repository.getPlaylist('LL'),
      ])
      const extras = await Promise.all(custom.map((playlist) => repository.getPlaylist(playlist.id)))
      const all: PlaylistWithVideos[] = []
      for (const playlist of [watchLater, liked, ...extras]) {
        if (playlist && playlist.videos.length > 0) all.push(playlist)
      }
      if (!cancelled) setPlaylists(all.filter((playlist) => matchesPlaylistQuery(playlist, query)))
    }

    load()
      .catch(() => {
        if (!cancelled) {
          setPlaylists([])
          setPlaylistsError('Could not load playlists. Check your connection and try again.')
        }
      })
      .finally(() => {
        if (!cancelled) setPlaylistsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [query, userId, reloadKey])

  // Subscription state for the Channels filter.
  useEffect(() => {
    if (!userId) {
      setSubscribedIds(new Set())
      return
    }
    let cancelled = false
    repository
      .getSubscribedChannelIds(userId)
      .then((ids) => {
        if (!cancelled) setSubscribedIds(new Set(ids))
      })
      .catch(() => {
        if (!cancelled) setSubscribedIds(new Set())
      })
    return () => {
      cancelled = true
    }
  }, [userId, reloadKey])

  const visibleVideos = useMemo(() => {
    const now = Date.now()
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000
    return sortVideoList(videos, sort).filter((video) => {
      if (hiddenIds.includes(video.id) || hiddenChannels.includes(video.channel_id)) return false
      if (filter === 'unwatched' && (progress[video.id] ?? 0) > 0) return false
      if (filter === 'recent' && new Date(video.published_at).getTime() < weekAgo) return false
      if (filter === 'live' && video.category_id !== 'live') return false
      if (appliedFilters.type !== 'all' && appliedFilters.type !== 'video') return false
      if (appliedFilters.liveOnly && video.category_id !== 'live') return false
      if (appliedFilters.duration !== 'any') {
        const seconds = video.duration_seconds || 0
        if (appliedFilters.duration === 'short' && !(seconds > 0 && seconds < 240)) return false
        if (appliedFilters.duration === 'medium' && !(seconds >= 240 && seconds <= 1200)) return false
        if (appliedFilters.duration === 'long' && !(seconds > 1200)) return false
      }
      if (appliedFilters.uploadDate !== 'any') {
        const age = Date.now() - new Date(video.published_at).getTime()
        const limit =
          appliedFilters.uploadDate === 'hour'
            ? 3600000
            : appliedFilters.uploadDate === 'today'
              ? 86400000
              : appliedFilters.uploadDate === 'week'
                ? 604800000
                : appliedFilters.uploadDate === 'month'
                  ? 2592000000
                  : 31536000000
        if (age > limit) return false
      }
      return true
    })
  }, [videos, sort, hiddenIds, hiddenChannels, filter, progress, appliedFilters])

  const visibleShorts = useMemo(
    () =>
      sortVideoList(shorts, sort).filter((short) => {
        if (hiddenIds.includes(short.id) || hiddenChannels.includes(short.channel_id)) return false
        if (appliedFilters.type !== 'all' && appliedFilters.type !== 'video') return false
        if (appliedFilters.liveOnly && short.category_id !== 'live') return false
        if (appliedFilters.duration !== 'any') {
          const seconds = short.duration_seconds || 0
          if (appliedFilters.duration === 'short' && !(seconds > 0 && seconds < 240)) return false
          if (appliedFilters.duration === 'medium' && !(seconds >= 240 && seconds <= 1200)) return false
          if (appliedFilters.duration === 'long' && !(seconds > 1200)) return false
        }
        if (appliedFilters.uploadDate !== 'any') {
          const age = Date.now() - new Date(short.published_at).getTime()
          const limit =
            appliedFilters.uploadDate === 'hour'
              ? 3600000
              : appliedFilters.uploadDate === 'today'
                ? 86400000
                : appliedFilters.uploadDate === 'week'
                  ? 604800000
                  : appliedFilters.uploadDate === 'month'
                    ? 2592000000
                    : 31536000000
          if (age > limit) return false
        }
        return true
      }),
    [shorts, sort, hiddenIds, hiddenChannels, appliedFilters],
  )

  const filteredChannels =
    appliedFilters.type === 'all' || appliedFilters.type === 'channel' ? channels : []
  const filteredPlaylists =
    appliedFilters.type === 'all' || appliedFilters.type === 'playlist' ? playlists : []

  const handleHidden = useCallback((videoId: string, channelId?: string) => {
    setHiddenIds((ids) => (ids.includes(videoId) ? ids : [...ids, videoId]))
    if (channelId) {
      setHiddenChannels((ids) => (ids.includes(channelId) ? ids : [...ids, channelId]))
    }
  }, [])

  const handleToggleSubscribe = async (channel: Channel) => {
    if (!userId) {
      showToast('Sign in to subscribe to channels')
      return
    }
    const next = !subscribedIds.has(channel.id)
    const apply = (subscribed: boolean) => {
      setSubscribedIds((prev) => {
        const copy = new Set(prev)
        if (subscribed) copy.add(channel.id)
        else copy.delete(channel.id)
        return copy
      })
      setChannels((prev) =>
        prev.map((item) =>
          item.id === channel.id
            ? {
                ...item,
                subscribers_count: Math.max(0, item.subscribers_count + (subscribed ? 1 : -1)),
              }
            : item,
        ),
      )
    }
    apply(next)
    try {
      await repository.setSubscription(userId, channel.id, next)
      showToast(next ? `Subscribed to ${channel.name}` : `Unsubscribed from ${channel.name}`)
    } catch {
      apply(!next)
      showToast('Could not update your subscription')
    }
  }

  const handleRetry = () => {
    reloadVideos()
    setReloadKey((key) => key + 1)
  }

  if (!query) {
    return (
      <div data-testid="results-page" className="mx-auto w-full max-w-[1100px] px-4 py-4 sm:py-6">
        <EmptyState
          icon={<Search size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Search Mewtube"
          description="Type in the search bar to find videos, Shorts, channels and playlists."
        />
      </div>
    )
  }

  const isVideoTab =
    filter === 'all' ||
    filter === 'videos' ||
    filter === 'shorts' ||
    filter === 'unwatched' ||
    filter === 'recent' ||
    filter === 'live'
  const activeLoading =
    filter === 'channels'
      ? channelsLoading
      : filter === 'playlists'
        ? playlistsLoading
        : filter === 'shorts'
          ? shortsLoading
          : videosLoading
  const activeError =
    filter === 'channels'
      ? channelsError
      : filter === 'playlists'
        ? playlistsError
        : filter === 'shorts'
          ? shortsError
          : videosError

  let summary = ''
  if (filter === 'channels') {
    summary = `${channels.length} ${channels.length === 1 ? 'channel' : 'channels'}`
  } else if (filter === 'playlists') {
    summary = `${playlists.length} ${playlists.length === 1 ? 'playlist' : 'playlists'}`
  } else {
    const count = filter === 'shorts' ? visibleShorts.length : visibleVideos.length
    summary = `About ${formatCompactNumber(count)} ${count === 1 ? 'result' : 'results'}`
  }

  return (
    <div
      data-testid="results-page"
      className="mx-auto w-full max-w-[1100px] px-4 py-4 sm:py-5 lg:py-6"
    >
      {/* Filter + sort chips */}
      <div
        data-testid="search-filters"
        className="no-scrollbar -mx-4 mb-4 flex items-center gap-3 overflow-x-auto px-4 pb-1"
      >
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            data-testid={`search-filter-${item.id}`}
            onClick={() => setFilter(item.id)}
            className={chipClass(filter === item.id)}
          >
            {item.label}
          </button>
        ))}
        {isVideoTab && (
          <>
            <span aria-hidden="true" className="bg-divider h-6 w-px shrink-0" />
            {SORTS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={sort === item.id}
                data-testid={`search-sort-${item.id}`}
                onClick={() => setSort(item.id)}
                className={chipClass(sort === item.id)}
              >
                {item.label}
              </button>
            ))}
          </>
        )}
        <button
          type="button"
          data-testid="search-filters-button"
          aria-label="Filters"
          aria-expanded={filtersOpen}
          onClick={() => {
            setDraftFilters(appliedFilters)
            setFiltersOpen(true)
          }}
          className="bg-chip text-text hover:bg-chip-hover ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium"
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          Filters
        </button>
      </div>

      {!activeLoading && !activeError && (
        <p data-testid="results-summary" className="text-text-secondary mb-4 text-sm">
          {summary} for <span className="text-text font-medium">“{query}”</span>
        </p>
      )}

      {activeLoading ? (
        filter === 'channels' ? (
          <div aria-busy="true" aria-label="Loading channels" className="flex flex-col gap-6">
            {Array.from({ length: 3 }, (_, index) => (
              <ChannelRowSkeleton key={index} />
            ))}
          </div>
        ) : filter === 'playlists' ? (
          <div aria-busy="true" aria-label="Loading playlists" className="flex flex-col gap-4">
            {Array.from({ length: 3 }, (_, index) => (
              <PlaylistRowSkeleton key={index} />
            ))}
          </div>
        ) : filter === 'shorts' ? (
          <div
            aria-busy="true"
            aria-label="Loading Shorts"
            className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          >
            {Array.from({ length: 5 }, (_, index) => (
              <ShortResultSkeleton key={index} />
            ))}
          </div>
        ) : (
          <div
            data-testid="results-loading"
            aria-busy="true"
            aria-label="Loading results"
            className="flex flex-col gap-4"
          >
            {Array.from({ length: 5 }, (_, index) => (
              <VideoRowSkeleton key={index} />
            ))}
          </div>
        )
      ) : activeError ? (
        <EmptyState
          icon={<WifiOff size={44} strokeWidth={1.5} aria-hidden="true" />}
          title="Something went wrong"
          description={activeError}
          action={
            <button
              type="button"
              onClick={handleRetry}
              className="bg-chip hover:bg-chip-hover text-text h-9 rounded-full px-4 text-sm font-medium"
            >
              Try again
            </button>
          }
        />
      ) : filter === 'channels' ? (
        filteredChannels.length === 0 ? (
          <EmptyState
            icon={<UsersRound size={44} strokeWidth={1.5} aria-hidden="true" />}
            title={`No channels found for “${query}”`}
            description="Try a channel name or handle, or check your spelling."
          />
        ) : (
          <div data-testid="channel-results" className="flex flex-col gap-6">
            {filteredChannels.map((channel) => (
              <ChannelResultRow
                key={channel.id}
                channel={channel}
                subscribed={subscribedIds.has(channel.id)}
                onToggleSubscribe={handleToggleSubscribe}
              />
            ))}
          </div>
        )
      ) : filter === 'playlists' ? (
        filteredPlaylists.length === 0 ? (
          <EmptyState
            icon={<ListVideo size={44} strokeWidth={1.5} aria-hidden="true" />}
            title={`No playlists found for “${query}”`}
            description={
              userId
                ? 'Save videos to Watch later or to your own playlists, then search for the playlist name here.'
                : 'Sign in to see your Watch later, Liked videos and playlists in search results.'
            }
          />
        ) : (
          <div data-testid="playlist-results" className="flex flex-col gap-4">
            {filteredPlaylists.map((playlist) => (
              <PlaylistResultRow key={playlist.id} playlist={playlist} />
            ))}
          </div>
        )
      ) : filter === 'shorts' ? (
        visibleShorts.length === 0 ? (
          <EmptyState
            icon={<Clapperboard size={44} strokeWidth={1.5} aria-hidden="true" />}
            title={`No Shorts found for “${query}”`}
            description="Try different keywords, or check your spelling."
          />
        ) : (
          <div
            data-testid="shorts-results"
            className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          >
            {visibleShorts.map((short) => (
              <ShortResultCard key={short.id} short={short} />
            ))}
          </div>
        )
      ) : visibleVideos.length === 0 ? (
        <EmptyState
          icon={<SearchX size={44} strokeWidth={1.5} aria-hidden="true" />}
          title={`No results found for “${query}”`}
          description="Try different keywords, or check your spelling."
          action={
            <Link
              to="/"
              className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
            >
              Back to Home
            </Link>
          }
        />
      ) : (
        <div data-testid="video-results" className="flex flex-col gap-4">
          {visibleVideos.map((video) => (
            <VideoRow
              key={video.id}
              video={video}
              progressPercent={progress[video.id]}
              onHidden={handleHidden}
            />
          ))}
        </div>
      )}

      {filtersOpen && (
        <div
          data-testid="search-filters-panel"
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onClick={() => {
            setDraftFilters(appliedFilters)
            setFiltersOpen(false)
          }}
        >
          <aside
            className="bg-bg h-full w-full max-w-sm overflow-y-auto border-l border-border p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-text text-lg font-semibold">Filters</h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => {
                  setDraftFilters(appliedFilters)
                  setFiltersOpen(false)
                }}
                className="text-text hover:bg-hover inline-flex size-9 items-center justify-center rounded-full"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <section className="mt-5">
              <h3 className="text-text text-sm font-semibold">Upload date</h3>
              <div className="mt-2 flex flex-col gap-2">
                {[
                  { value: 'any', label: 'Any time' },
                  { value: 'hour', label: 'Last hour' },
                  { value: 'today', label: 'Today' },
                  { value: 'week', label: 'This week' },
                  { value: 'month', label: 'This month' },
                  { value: 'year', label: 'This year' },
                ].map((option) => (
                  <label key={option.value} className="text-text flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="upload-date"
                      checked={draftFilters.uploadDate === option.value}
                      onChange={() =>
                        setDraftFilters((current) => ({
                          ...current,
                          uploadDate: option.value as UploadDateFilter,
                        }))
                      }
                      className="accent-link size-4"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </section>

            <section className="mt-5">
              <h3 className="text-text text-sm font-semibold">Type</h3>
              <div className="mt-2 flex flex-col gap-2">
                {[
                  { value: 'all', label: 'All' },
                  { value: 'video', label: 'Video' },
                  { value: 'channel', label: 'Channel' },
                  { value: 'playlist', label: 'Playlist' },
                ].map((option) => (
                  <label key={option.value} className="text-text flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="result-type"
                      checked={draftFilters.type === option.value}
                      onChange={() =>
                        setDraftFilters((current) => ({
                          ...current,
                          type: option.value as TypeFilter,
                        }))
                      }
                      className="accent-link size-4"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </section>

            <section className="mt-5">
              <h3 className="text-text text-sm font-semibold">Duration</h3>
              <div className="mt-2 flex flex-col gap-2">
                {[
                  { value: 'any', label: 'Any' },
                  { value: 'short', label: 'Under 4 minutes' },
                  { value: 'medium', label: '4-20 minutes' },
                  { value: 'long', label: 'Over 20 minutes' },
                ].map((option) => (
                  <label key={option.value} className="text-text flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="duration"
                      checked={draftFilters.duration === option.value}
                      onChange={() =>
                        setDraftFilters((current) => ({
                          ...current,
                          duration: option.value as DurationFilter,
                        }))
                      }
                      className="accent-link size-4"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </section>

            <section className="mt-5">
              <h3 className="text-text text-sm font-semibold">Features</h3>
              <div className="mt-2 flex flex-col gap-2">
                <label className="text-text flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={draftFilters.liveOnly}
                    onChange={(event) =>
                      setDraftFilters((current) => ({
                        ...current,
                        liveOnly: event.target.checked,
                      }))
                    }
                    className="accent-link size-4"
                  />
                  Live
                </label>
              </div>
            </section>

            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraftFilters(appliedFilters)
                  setFiltersOpen(false)
                }}
                className="bg-chip hover:bg-chip-hover text-text h-9 flex-1 rounded-full text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="search-filters-apply"
                onClick={() => {
                  setAppliedFilters(draftFilters)
                  setFiltersOpen(false)
                }}
                className="bg-link text-bg h-9 flex-1 rounded-full text-sm font-medium hover:opacity-90"
              >
                Apply
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
