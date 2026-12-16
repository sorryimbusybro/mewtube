import { useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Clock, ListPlus } from 'lucide-react'
import type { VideoWithChannel } from '@/types'
import { formatDuration, formatViews, timeAgo } from '@/lib/format'
import { repository } from '@/lib/data'
import { addToQueue } from '@/features/videos/prefs'
import { Avatar } from '@/components/ui/Avatar'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { VideoMenu } from './VideoMenu'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'

interface VideoCardProps {
  video: VideoWithChannel
  /** Notifies the parent when Watch later state changes (optional). */
  onWatchLaterChange?: (videoId: string, saved: boolean) => void
  /** Notifies the parent when the user picks "Not interested". */
  onHidden?: (videoId: string) => void
}

function QuickAction({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: (event: MouseEvent<HTMLButtonElement>) => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-8 items-center justify-center rounded-lg bg-black/80 text-white transition-colors hover:bg-black"
    >
      {children}
    </button>
  )
}

/**
 * Standard YouTube-style video card:
 * 16:9 thumbnail with duration badge, 36px avatar, 2-line title, channel + verified
 * badge, views + age. On hover (desktop) it reveals a quick actions stack
 * ("Add to queue", "Save to Watch later") and the overflow menu button.
 */
export function VideoCard({ video, onWatchLaterChange, onHidden }: VideoCardProps) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [saved, setSaved] = useState(false)
  const watchUrl = `/watch?v=${encodeURIComponent(video.id)}`
  const channelUrl = `/channel/${encodeURIComponent(video.channel_id)}`

  const handleWatchLater = async (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    if (!user) {
      showToast('Sign in to save videos to Watch later')
      return
    }
    try {
      const next = await repository.toggleWatchLater(user.id, video.id)
      setSaved(next)
      onWatchLaterChange?.(video.id, next)
      showToast(next ? 'Saved to Watch later' : 'Removed from Watch later')
    } catch {
      showToast('Could not update Watch later')
    }
  }

  const handleQueue = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    const added = addToQueue(video.id)
    showToast(added ? 'Added to queue' : 'Already in your queue')
  }

  return (
    <article data-testid="video-card" data-video-id={video.id} className="group min-w-0">
      <div className="relative">
        <Link
          to={watchUrl}
          aria-label={video.title}
          data-testid="video-thumbnail-link"
          className="bg-chip relative block aspect-video overflow-hidden rounded-xl"
        >
          <img
            src={video.thumbnail_url}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="h-full w-full object-cover"
          />
          <span className="pointer-events-none absolute right-1 bottom-1 rounded-[4px] bg-black/80 px-1 py-0.5 text-xs leading-[14px] font-medium text-white tabular-nums md:transition-opacity md:group-hover:opacity-0">
            {formatDuration(video.duration_seconds)}
          </span>
          {(video.visibility ?? 'public') !== 'public' && (
            <span className="absolute top-1.5 left-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white capitalize">
              {video.visibility}
            </span>
          )}
        </Link>

        {/* Desktop hover quick actions */}
        <div className="pointer-events-none absolute right-1.5 bottom-1.5 hidden translate-y-1 gap-1 opacity-0 transition-all duration-150 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 md:flex">
          <QuickAction label="Add to queue" onClick={handleQueue}>
            <ListPlus size={18} aria-hidden="true" />
          </QuickAction>
          <QuickAction
            label={saved ? 'Remove from Watch later' : 'Save to Watch later'}
            onClick={handleWatchLater}
          >
            <Clock size={18} aria-hidden="true" className={saved ? 'fill-current' : ''} />
          </QuickAction>
        </div>
      </div>

      <div className="mt-3 flex items-start gap-3">
        <Link
          to={channelUrl}
          tabIndex={-1}
          aria-label={video.channel.name}
          className="mt-0.5 shrink-0 rounded-full"
        >
          <Avatar src={video.channel.avatar_url} name={video.channel.name} size={36} />
        </Link>

        <div className="min-w-0 flex-1">
          <Link
            to={watchUrl}
            data-testid="video-title-link"
            className="text-text line-clamp-2 text-[15px] leading-[22px] font-medium sm:text-base"
          >
            {video.title}
          </Link>
          <Link
            to={channelUrl}
            className="text-text-secondary hover:text-text mt-1 flex w-fit max-w-full items-center gap-1 text-sm"
          >
            <span className="truncate">{video.channel.name}</span>
            {video.channel.is_verified && <VerifiedBadge />}
          </Link>
          <p className="text-text-secondary text-sm leading-5">
            {formatViews(video.views_count)} • {timeAgo(video.published_at)}
          </p>
        </div>

        <VideoMenu
          video={video}
          saved={saved}
          onSavedChange={(next) => {
            setSaved(next)
            onWatchLaterChange?.(video.id, next)
          }}
          onHidden={onHidden}
          triggerClassName="-mt-1 -mr-2 shrink-0"
        />
      </div>
    </article>
  )
}
