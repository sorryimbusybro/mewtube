import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import type { Channel } from '@/types'
import { formatSubscriberCount } from '@/lib/format'
import { Avatar } from '@/components/ui/Avatar'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'

interface ChannelResultRowProps {
  channel: Channel
  subscribed: boolean
  onToggleSubscribe: (channel: Channel) => Promise<void> | void
}

/** Channel result row for the Channels filter on /results. */
export function ChannelResultRow({ channel, subscribed, onToggleSubscribe }: ChannelResultRowProps) {
  const [busy, setBusy] = useState(false)
  const channelUrl = `/channel/${encodeURIComponent(channel.id)}`

  const handleClick = async () => {
    if (busy) return
    setBusy(true)
    try {
      await onToggleSubscribe(channel)
    } finally {
      setBusy(false)
    }
  }

  return (
    <article
      data-testid="channel-result-row"
      data-channel-id={channel.id}
      className="flex items-start gap-3 md:gap-6"
    >
      <Link to={channelUrl} tabIndex={-1} aria-label={channel.name} className="shrink-0 rounded-full">
        <span className="hidden md:block">
          <Avatar src={channel.avatar_url} name={channel.name} size={136} />
        </span>
        <span className="md:hidden">
          <Avatar src={channel.avatar_url} name={channel.name} size={80} />
        </span>
      </Link>

      <div className="min-w-0 flex-1 md:pt-1">
        <Link to={channelUrl} className="inline-flex max-w-full items-center gap-1.5">
          <h3 className="text-text truncate text-base leading-6 font-medium md:text-lg md:leading-7">
            {channel.name}
          </h3>
          {channel.is_verified && <VerifiedBadge size={16} />}
        </Link>
        <p className="text-text-secondary mt-0.5 text-xs leading-5 md:text-sm">
          {channel.handle} • {formatSubscriberCount(channel.subscribers_count)}
        </p>
        {channel.description && (
          <p className="text-text-secondary mt-1 line-clamp-2 text-xs leading-5 md:mt-2 md:text-sm">
            {channel.description}
          </p>
        )}
        <button
          type="button"
          aria-pressed={subscribed}
          disabled={busy}
          data-testid="search-channel-subscribe"
          onClick={() => void handleClick()}
          className={`mt-3 inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-60 ${
            subscribed ? 'bg-chip text-text hover:bg-chip-hover' : 'bg-text text-bg hover:opacity-90'
          }`}
        >
          {subscribed && <Bell size={18} aria-hidden="true" />}
          {subscribed ? 'Subscribed' : 'Subscribe'}
        </button>
      </div>
    </article>
  )
}

/** Loading placeholder for a channel result row. */
export function ChannelRowSkeleton() {
  return (
    <div aria-hidden="true" className="flex items-start gap-3 md:gap-6">
      <div className="skeleton size-20 shrink-0 rounded-full md:size-[136px]" />
      <div className="min-w-0 flex-1 space-y-3 md:pt-1">
        <div className="skeleton h-6 w-48 rounded" />
        <div className="skeleton h-4 w-64 max-w-full rounded" />
        <div className="skeleton hidden h-4 w-[70%] rounded md:block" />
        <div className="skeleton h-9 w-24 rounded-full" />
      </div>
    </div>
  )
}
