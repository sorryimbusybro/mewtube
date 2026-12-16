import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PlaySquare } from 'lucide-react'
import type { Channel, VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { VideoGrid } from '@/components/video/VideoGrid'
import { useAuth } from '@/features/auth/auth-context'

/** /feed/subscriptions — latest videos from the channels you follow, with channel chips. */
export function SubscriptionsPage() {
  const { user } = useAuth()
  const [channels, setChannels] = useState<Channel[]>([])
  const [videos, setVideos] = useState<VideoWithChannel[]>([])
  const [loading, setLoading] = useState(true)
  const [activeChannel, setActiveChannel] = useState<string>('all')
  const [error, setError] = useState(false)

  const load = useCallback(async () => {
    if (!user) {
      setChannels([])
      setVideos([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(false)
    try {
      const ids = await repository.getSubscribedChannelIds(user.id)
      const [channelList, videoList] = await Promise.all([
        Promise.all(ids.map((id) => repository.getChannel(id))),
        repository.listSubscriptionVideos(user.id),
      ])
      setChannels(channelList.filter((c): c is Channel => Boolean(c)))
      setVideos(videoList)
    } catch {
      setError(true)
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
          icon={<PlaySquare size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Don't miss new videos"
          description="Sign in to see updates from your favorite channels."
        />
      </div>
    )
  }

  if (!loading && !error && channels.length === 0) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<PlaySquare size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="No subscriptions yet"
          description="Subscribe to channels you like. Their new videos will show up here."
          action={
            <Link
              to="/"
              className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
            >
              Explore channels
            </Link>
          }
        />
      </div>
    )
  }

  const shown = activeChannel === 'all' ? videos : videos.filter((v) => v.channel_id === activeChannel)

  return (
    <div data-testid="subscriptions-page" className="mx-auto w-full max-w-[2200px] px-3 pt-4 pb-10 sm:px-4 lg:px-6">
      <h1 className="text-text mb-3 text-2xl font-bold">Subscriptions</h1>

      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveChannel('all')}
          data-testid="sub-channel-all"
          className={`h-8 shrink-0 rounded-lg px-3 text-sm font-medium ${
            activeChannel === 'all' ? 'bg-chip-active text-chip-active-text' : 'bg-chip hover:bg-chip-hover text-text'
          }`}
        >
          All
        </button>
        {channels.map((channel) => (
          <button
            key={channel.id}
            type="button"
            onClick={() => setActiveChannel(channel.id)}
            data-testid="sub-channel-chip"
            aria-pressed={activeChannel === channel.id}
            className={`flex h-8 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium ${
              activeChannel === channel.id
                ? 'bg-chip-active text-chip-active-text'
                : 'bg-chip hover:bg-chip-hover text-text'
            }`}
          >
            <Avatar src={channel.avatar_url} name={channel.name} size={22} />
            <span className="flex items-center gap-1">
              {channel.name}
              {channel.is_verified && <VerifiedBadge size={12} />}
            </span>
          </button>
        ))}
      </div>

      {error ? (
        <EmptyState
          icon={<PlaySquare size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Something went wrong"
          description="Could not load your subscription feed."
          action={
            <button
              type="button"
              onClick={() => void load()}
              className="bg-chip hover:bg-chip-hover text-text h-9 rounded-full px-4 text-sm font-medium"
            >
              Try again
            </button>
          }
        />
      ) : (
        <VideoGrid
          videos={shown}
          loading={loading}
          skeletonCount={8}
          emptyTitle="No new videos here yet"
          emptyDescription="Videos from the channels you follow will show up here."
        />
      )}
    </div>
  )
}
