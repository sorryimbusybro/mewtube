import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Bell, VideoOff, WifiOff } from 'lucide-react'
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

type ChannelTab = 'home' | 'videos' | 'shorts' | 'about'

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

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    setChannel(null)
    setVideos([])
    setShorts([])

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

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[2200px] animate-pulse px-3 pt-4 sm:px-4 lg:px-6" aria-busy="true">
        <div className="skeleton aspect-[6.2/1] w-full rounded-xl" />
        <div className="mt-4 flex items-center gap-4">
          <div className="skeleton size-20 rounded-full sm:size-32" />
          <div className="space-y-2">
            <div className="skeleton h-7 w-48 rounded" />
            <div className="skeleton h-4 w-32 rounded" />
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
    ...(shorts.length > 0 ? [{ id: 'shorts' as const, label: 'Shorts' }] : []),
    { id: 'about', label: 'About' },
  ]

  const featured = videos[0]
  const latest = videos.slice(1)

  return (
    <div data-testid="channel-page" className="mx-auto w-full max-w-[2200px] px-3 pt-3 pb-10 sm:px-4 lg:px-6">
      {/* Banner */}
      <div className="bg-chip aspect-[6.2/1] w-full overflow-hidden rounded-xl sm:rounded-2xl">
        {channel.banner_url && (
          <img
            src={channel.banner_url}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        )}
      </div>

      {/* Channel header */}
      <div className="flex flex-col gap-4 px-1 pt-4 sm:flex-row sm:items-center sm:gap-6 sm:px-4">
        <Avatar
          src={channel.avatar_url}
          name={channel.name}
          size={96}
          className="sm:-mt-12 sm:ring-4 sm:ring-bg"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-text text-2xl leading-8 font-bold sm:text-3xl">{channel.name}</h1>
            {channel.is_verified && <VerifiedBadge size={20} />}
          </div>
          <p className="text-text-secondary mt-1 text-sm">
            <span data-testid="channel-handle">{channel.handle}</span> ·{' '}
            <span data-testid="channel-subscribers-count">
              {formatSubscriberCount(channel.subscribers_count)}
            </span>{' '}
            · {videos.length + shorts.length} {videos.length + shorts.length === 1 ? 'video' : 'videos'}
          </p>
          {channel.description && (
            <p className="text-text-secondary mt-1 line-clamp-2 text-sm">{channel.description}</p>
          )}
        </div>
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
      </div>

      {/* Tabs */}
      <div className="border-divider mt-4 flex gap-6 overflow-x-auto border-b px-1 no-scrollbar sm:px-4" role="tablist">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            data-testid={`channel-tab-${item.id}`}
            onClick={() => setTab(item.id)}
            className={`text-text h-11 shrink-0 border-b-2 text-sm font-medium transition-colors ${
              tab === item.id ? 'border-text' : 'border-transparent opacity-70 hover:opacity-100'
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
          <div data-testid="channel-shorts-tab" className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {shorts.map((short) => (
              <Link
                key={short.id}
                to={`/shorts/${encodeURIComponent(short.id)}`}
                className="bg-chip relative block aspect-[9/16] overflow-hidden rounded-xl"
              >
                <img src={short.thumbnail_url} alt={short.title} className="h-full w-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-gradient-to-t from-black/80 to-transparent p-2 pt-6 text-sm font-medium text-white">
                  {short.title}
                </span>
              </Link>
            ))}
          </div>
        )}

        {tab === 'about' && (
          <div data-testid="channel-about-tab" className="max-w-3xl space-y-4 px-1 sm:px-4">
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
                Videos: <span className="text-text font-medium">{videos.length + shorts.length}</span>
              </p>
              <p className="text-text-secondary">
                Joined: <span className="text-text font-medium">{formatFullDate(channel.created_at)}</span>
              </p>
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
