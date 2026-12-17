import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  Bell,
  BellRing,
  Clapperboard,
  ExternalLink,
  Heart,
  Link2,
  ListVideo,
  MessageSquare,
  Radio,
  VideoOff,
  WifiOff,
} from 'lucide-react'
import type { Channel, VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { formatCompactNumber, formatFullDate, formatSubscriberCount, formatViews, timeAgo } from '@/lib/format'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { VideoGrid } from '@/components/video/VideoGrid'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { NotFoundPage } from './NotFoundPage'

type ChannelTab = 'home' | 'videos' | 'shorts' | 'live' | 'playlists' | 'community' | 'about'

interface ChannelViewProps {
  channelId?: string
  handle?: string
}

function ChannelView({ channelId, handle }: ChannelViewProps) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [channel, setChannel] = useState<Channel | null>(null)
  const [videos, setVideos] = useState<VideoWithChannel[]>([])
  const [shorts, setShorts] = useState<VideoWithChannel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [tab, setTab] = useState<ChannelTab>('home')
  const [subscribed, setSubscribed] = useState(false)
  const [notify, setNotify] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    setChannel(null)
    setVideos([])
    setShorts([])
    setTab('home')

    const load = async () => {
      const found = channelId
        ? await repository.getChannel(channelId)
        : await repository.getChannelByHandle(handle ?? '')
      if (cancelled) return
      if (!found) {
        setChannel(null)
        setLoading(false)
        return
      }
      setChannel(found)
      const isOwner = Boolean(user && found.owner_id === user.id)
      const query = {
        channelId: found.id,
        includeAll: isOwner,
        includeShorts: true,
        sort: 'newest' as const,
        limit: 100,
      }
      const all = await repository.listVideos(query as Parameters<typeof repository.listVideos>[0])
      if (cancelled) return
      setVideos(all.filter((v) => !v.is_short))
      setShorts(all.filter((v) => v.is_short))
      setLoading(false)
    }

    load().catch(() => {
      if (cancelled) return
      setError(true)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [channelId, handle, user, reloadKey])

  const loadSubscribed = useCallback(async () => {
    if (!user || !channel) {
      setSubscribed(false)
      return
    }
    try {
      const ids = await repository.getSubscribedChannelIds(user.id)
      setSubscribed(ids.includes(channel.id))
    } catch {
      setSubscribed(false)
    }
  }, [user, channel])

  useEffect(() => {
    void loadSubscribed()
  }, [loadSubscribed])

  const handleSubscribe = async () => {
    if (!user) {
      showToast('Sign in to subscribe to channels')
      return
    }
    if (!channel) return
    const next = !subscribed
    setSubscribed(next)
    if (next) setNotify(true)
    setChannel((current) =>
      current
        ? {
            ...current,
            subscribers_count: Math.max(0, current.subscribers_count + (next ? 1 : -1)),
          }
        : current,
    )
    try {
      await repository.setSubscription(user.id, channel.id, next)
      showToast(next ? `Subscribed to ${channel.name}` : `Unsubscribed from ${channel.name}`)
    } catch {
      setSubscribed(!next)
      showToast('Could not update your subscription')
    }
  }

  const handleBell = () => {
    if (!subscribed) {
      showToast('Subscribe to turn on notifications for this channel')
      return
    }
    const next = !notify
    setNotify(next)
    showToast(next ? 'Notifications on for this channel' : 'Notifications off for this channel')
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[2200px] animate-pulse px-3 pt-3 sm:px-4 lg:px-6" aria-busy="true">
        <div className="skeleton aspect-[16/9] w-full rounded-xl sm:aspect-[6.2/1] sm:rounded-2xl" />
        <div className="mt-4 flex items-end gap-4 sm:-mt-16 sm:px-4">
          <div className="skeleton size-20 rounded-full ring-4 ring-bg sm:size-40" />
          <div className="flex-1 space-y-2 pb-2">
            <div className="skeleton h-8 w-56 rounded" />
            <div className="skeleton h-4 w-64 rounded" />
            <div className="skeleton h-4 w-80 max-w-full rounded" />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<WifiOff size={44} strokeWidth={1.5} aria-hidden="true" />}
          title="Something went wrong"
          description="Could not load this channel. Check your connection and try again."
          action={
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="bg-chip hover:bg-chip-hover text-text h-9 rounded-full px-4 text-sm font-medium"
            >
              Try again
            </button>
          }
        />
      </div>
    )
  }

  if (!channel) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<VideoOff size={44} strokeWidth={1.5} aria-hidden="true" />}
          title="This channel isn't available"
          description="The handle or channel link may be wrong."
          action={
            <Link
              to="/"
              className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
            >
              Back to Home
            </Link>
          }
        />
      </div>
    )
  }

  const tabs: { id: ChannelTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'videos', label: 'Videos' },
    { id: 'shorts', label: 'Shorts' },
    { id: 'live', label: 'Live' },
    { id: 'playlists', label: 'Playlists' },
    { id: 'community', label: 'Community' },
    { id: 'about', label: 'About' },
  ]

  const featured = videos[0]
  const latest = videos.slice(1)
  const liveVideos = videos.filter((video) => video.category_id === 'live')
  const totalVideos = videos.length + shorts.length

  return (
    <div data-testid="channel-page" className="mx-auto w-full max-w-[2200px] px-3 pt-3 pb-10 sm:px-4 lg:px-6">
      {/* Banner: image with a dark gradient when present, neutral grey otherwise */}
      <div className="bg-chip relative aspect-[16/9] w-full overflow-hidden rounded-xl sm:aspect-[6.2/1] sm:rounded-2xl">
        {channel.banner_url ? (
          <>
            <img
              src={channel.banner_url}
              alt=""
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent"
            />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="from-chip via-elevated to-chip absolute inset-0 bg-gradient-to-r"
          />
        )}
      </div>

      {/* Channel header */}
      <div className="px-1 sm:px-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
          <div className="relative -mt-8 shrink-0 sm:-mt-20">
            <span className="block sm:hidden">
              <Avatar
                src={channel.avatar_url}
                name={channel.name}
                size={80}
                className="ring-4 ring-bg"
              />
            </span>
            <span className="hidden sm:block">
              <Avatar
                src={channel.avatar_url}
                name={channel.name}
                size={160}
                className="ring-4 ring-bg"
              />
            </span>
          </div>

          <div className="min-w-0 flex-1 sm:pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-text text-[28px] leading-9 font-bold sm:text-4xl sm:leading-10">
                {channel.name}
              </h1>
              {channel.is_verified && <VerifiedBadge size={22} />}
            </div>
            <p className="text-text-secondary mt-1 text-sm">
              <span data-testid="channel-handle">{channel.handle}</span> ·{' '}
              <span data-testid="channel-subscribers-count">
                {formatSubscriberCount(channel.subscribers_count)}
              </span>{' '}
              · {totalVideos} {totalVideos === 1 ? 'video' : 'videos'}
            </p>
            {channel.description && (
              <p className="text-text-secondary mt-1 line-clamp-2 text-sm">{channel.description}</p>
            )}
            <button
              type="button"
              onClick={() => setTab('about')}
              data-testid="channel-links-button"
              className="text-text hover:bg-hover mt-1.5 inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-sm font-medium"
            >
              <Link2 size={16} aria-hidden="true" />
              Links
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:pb-2">
            <button
              type="button"
              onClick={() => void handleSubscribe()}
              aria-pressed={subscribed}
              data-testid="channel-subscribe-button"
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors ${
                subscribed ? 'bg-chip text-text hover:bg-chip-hover' : 'bg-text text-bg hover:opacity-90'
              }`}
            >
              {subscribed && <Bell size={18} aria-hidden="true" />}
              {subscribed ? 'Subscribed' : 'Subscribe'}
            </button>
            {channel.is_verified && (
              <button
                type="button"
                onClick={() => showToast('Channel memberships are not available in this demo')}
                data-testid="channel-join-button"
                className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium"
              >
                <Heart size={18} aria-hidden="true" />
                Join
              </button>
            )}
            <button
              type="button"
              onClick={handleBell}
              aria-label={notify ? 'Notifications on for this channel' : 'Notifications off for this channel'}
              aria-pressed={notify}
              data-testid="channel-bell-button"
              className="bg-chip hover:bg-chip-hover text-text inline-flex size-9 shrink-0 items-center justify-center rounded-full"
            >
              {notify ? <BellRing size={20} aria-hidden="true" /> : <Bell size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div
        className="border-divider no-scrollbar mt-4 flex gap-6 overflow-x-auto border-b px-1 sm:px-4"
        role="tablist"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            data-testid={`channel-tab-${item.id}`}
            onClick={() => setTab(item.id)}
            className={`text-text h-12 shrink-0 border-b-2 text-sm font-medium whitespace-nowrap transition-colors ${
              tab === item.id
                ? 'border-text'
                : 'text-text-secondary hover:text-text border-transparent'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="pt-6">
        {tab === 'home' && (
          <div data-testid="channel-home-tab">
            {featured ? (
              <div className="mb-8 grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center">
                <Link
                  to={`/watch?v=${encodeURIComponent(featured.id)}`}
                  className="bg-chip block aspect-video overflow-hidden rounded-xl"
                >
                  <img
                    src={featured.thumbnail_url}
                    alt={featured.title}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="min-w-0">
                  <p className="text-text-secondary text-xs font-medium tracking-wide uppercase">
                    Featured video
                  </p>
                  <Link to={`/watch?v=${encodeURIComponent(featured.id)}`}>
                    <h2 className="text-text mt-1 text-xl leading-7 font-bold sm:text-2xl">
                      {featured.title}
                    </h2>
                  </Link>
                  <p className="text-text-secondary mt-2 text-sm">
                    {formatViews(featured.views_count)} · {timeAgo(featured.published_at)}
                  </p>
                  <p className="text-text-secondary mt-2 line-clamp-3 text-sm leading-5">
                    {featured.description}
                  </p>
                  <Link
                    to={`/watch?v=${encodeURIComponent(featured.id)}`}
                    data-testid="channel-featured-link"
                    className="bg-text text-bg mt-4 inline-flex h-9 items-center rounded-full px-4 text-sm font-medium hover:opacity-90"
                  >
                    Watch now
                  </Link>
                </div>
              </div>
            ) : (
              <p className="text-text-secondary mb-6 text-sm">This channel has no videos yet.</p>
            )}
            {latest.length > 0 && (
              <>
                <h2 className="text-text mb-4 text-lg font-bold">Latest uploads</h2>
                <VideoGrid videos={latest} skeletonCount={4} />
              </>
            )}
          </div>
        )}

        {tab === 'videos' && (
          <div data-testid="channel-videos-tab">
            <VideoGrid
              videos={videos}
              skeletonCount={8}
              emptyTitle="No videos yet"
              emptyDescription="This channel has not uploaded a video yet."
            />
          </div>
        )}

        {tab === 'shorts' && (
          <div data-testid="channel-shorts-tab">
            {shorts.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {shorts.map((short) => (
                  <Link
                    key={short.id}
                    to={`/shorts/${encodeURIComponent(short.id)}`}
                    className="bg-chip relative block aspect-[9/16] overflow-hidden rounded-xl"
                  >
                    <img
                      src={short.thumbnail_url}
                      alt={short.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-gradient-to-t from-black/80 to-transparent p-2 pt-6 text-sm font-medium text-white">
                      {short.title}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Clapperboard size={40} strokeWidth={1.5} aria-hidden="true" />}
                title="No Shorts yet"
                description="This channel has not posted a Short yet."
              />
            )}
          </div>
        )}

        {tab === 'live' && (
          <div data-testid="channel-live-tab">
            {liveVideos.length > 0 ? (
              <VideoGrid videos={liveVideos} skeletonCount={4} />
            ) : (
              <EmptyState
                icon={<Radio size={40} strokeWidth={1.5} aria-hidden="true" />}
                title="No live videos"
                description="This channel has no live streams or replays yet."
              />
            )}
          </div>
        )}

        {tab === 'playlists' && (
          <div data-testid="channel-playlists-tab">
            <EmptyState
              icon={<ListVideo size={40} strokeWidth={1.5} aria-hidden="true" />}
              title="No playlists yet"
              description="Channel playlists will appear here."
            />
          </div>
        )}

        {tab === 'community' && (
          <div data-testid="channel-community-tab">
            <EmptyState
              icon={<MessageSquare size={40} strokeWidth={1.5} aria-hidden="true" />}
              title="No community posts yet"
              description="This channel has not posted to Community yet."
            />
          </div>
        )}

        {tab === 'about' && (
          <div data-testid="channel-about-tab" className="max-w-3xl space-y-5 px-1 sm:px-4">
            <section>
              <h2 className="text-text text-lg font-bold">About</h2>
              <p className="text-text mt-2 text-sm leading-6 whitespace-pre-line">
                {channel.description || 'This channel has no description yet.'}
              </p>
            </section>
            <section className="border-divider space-y-2 border-t pt-4 text-sm">
              <p className="text-text-secondary">
                Handle: <span className="text-text font-medium">{channel.handle}</span>
              </p>
              <p className="text-text-secondary">
                Subscribers: <span className="text-text font-medium">{formatCompactNumber(channel.subscribers_count)}</span>
              </p>
              <p className="text-text-secondary">
                Videos: <span className="text-text font-medium">{totalVideos}</span>
              </p>
              <p className="text-text-secondary">
                Joined: <span className="text-text font-medium">{formatFullDate(channel.created_at)}</span>
              </p>
            </section>
            <section className="border-divider border-t pt-4">
              <h2 className="text-text text-lg font-bold">Links</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => showToast('No website link is set for this demo channel')}
                  className="text-link hover:bg-link/10 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium"
                >
                  <ExternalLink size={16} aria-hidden="true" />
                  Website
                </button>
                <button
                  type="button"
                  onClick={() => showToast('No social links are set for this demo channel')}
                  className="text-link hover:bg-link/10 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium"
                >
                  <Link2 size={16} aria-hidden="true" />
                  Social
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}

/** /channel/:channelId */
export function ChannelPage() {
  const { channelId } = useParams()
  return <ChannelView key={channelId} channelId={channelId} />
}

/** /@handle. Falls back to the 404 page for other unknown paths. */
export function HandleRoutePage() {
  const { pathname } = useLocation()
  if (!pathname.startsWith('/@')) return <NotFoundPage />
  const handle = decodeURIComponent(pathname.slice(1)).replace(/\/$/, '')
  return <ChannelView key={handle} handle={handle} />
}
