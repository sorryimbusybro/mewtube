import { Link } from 'react-router-dom'
import type { VideoWithChannel } from '@/types'
import { formatViews, timeAgo } from '@/lib/format'
import { useVideoActions } from '@/features/videos/useVideoActions'
import { Avatar } from '@/components/ui/Avatar'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { VideoMenu } from './VideoMenu'
import { VideoThumbnail } from './VideoThumbnail'

interface VideoRowProps {
  video: VideoWithChannel
  progressPercent?: number
  onHidden?: (videoId: string, channelId?: string) => void
}

/**
 * YouTube-style search result row. Desktop: 360px thumbnail on the left, title,
 * channel line with 24px avatar, views + age, 2-line snippet, menu on the right.
 * Phone: full-width thumbnail, then 36px avatar + title/meta/snippet.
 */
export function VideoRow({ video, progressPercent, onHidden }: VideoRowProps) {
  const actions = useVideoActions(video, undefined, onHidden)
  const watchUrl = `/watch?v=${encodeURIComponent(video.id)}`
  const channelUrl = `/channel/${encodeURIComponent(video.channel_id)}`

  return (
    <article
      data-testid="video-row"
      data-video-id={video.id}
      className="group flex min-w-0 flex-col gap-3 md:flex-row md:gap-4"
    >
      <VideoThumbnail
        video={video}
        saved={actions.saved}
        onToggleWatchLater={() => void actions.toggleWatchLater()}
        onAddToQueue={actions.addToQueue}
        progressPercent={progressPercent}
        className="w-full shrink-0 md:w-[360px]"
      />

      <div className="flex min-w-0 flex-1 items-start gap-3 md:gap-0">
        <Link
          to={channelUrl}
          tabIndex={-1}
          aria-label={video.channel.name}
          className="mt-0.5 shrink-0 rounded-full md:hidden"
        >
          <Avatar src={video.channel.avatar_url} name={video.channel.name} size={36} />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1">
            <Link
              to={watchUrl}
              data-testid="video-row-title"
              className="text-text line-clamp-2 min-w-0 flex-1 text-[16px] leading-[22px] font-medium md:text-xl md:leading-7"
            >
              {video.title}
            </Link>
            <VideoMenu
              video={video}
              saved={actions.saved}
              onSavedChange={actions.updateSaved}
              onHidden={onHidden}
              triggerClassName="-mt-1.5 -mr-2 shrink-0"
            />
          </div>

          {/* Desktop channel line */}
          <div className="mt-1 hidden items-center gap-2 md:flex">
            <Link to={channelUrl} tabIndex={-1} aria-label={video.channel.name} className="rounded-full">
              <Avatar src={video.channel.avatar_url} name={video.channel.name} size={24} />
            </Link>
            <Link
              to={channelUrl}
              className="text-text-secondary hover:text-text inline-flex min-w-0 items-center gap-1 text-sm"
            >
              <span className="truncate">{video.channel.name}</span>
              {video.channel.is_verified && <VerifiedBadge />}
            </Link>
          </div>

          {/* Phone channel name */}
          <Link
            to={channelUrl}
            className="text-text-secondary hover:text-text mt-0.5 flex w-fit max-w-full items-center gap-1 text-[13px] leading-5 md:hidden"
          >
            <span className="truncate">{video.channel.name}</span>
            {video.channel.is_verified && <VerifiedBadge />}
          </Link>

          <p className="text-text-secondary mt-0.5 text-xs leading-5 md:mt-1 md:text-sm">
            {formatViews(video.views_count)} • {timeAgo(video.published_at)}
          </p>

          {video.description && (
            <p className="text-text-secondary mt-1 line-clamp-2 text-xs leading-5 md:mt-2 md:text-sm">
              {video.description}
            </p>
          )}
        </div>
      </div>
    </article>
  )
}

/** Loading placeholder that mirrors the VideoRow layout. */
export function VideoRowSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3 md:flex-row md:gap-4">
      <div className="skeleton aspect-video w-full shrink-0 rounded-xl md:w-[360px]" />
      <div className="flex min-w-0 flex-1 items-start gap-3 md:gap-0">
        <div className="skeleton size-9 shrink-0 rounded-full md:hidden" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="skeleton h-5 w-[92%] rounded md:h-6" />
          <div className="skeleton h-5 w-[60%] rounded md:h-6" />
          <div className="skeleton h-4 w-[38%] rounded" />
          <div className="skeleton hidden h-4 w-[78%] rounded md:block" />
          <div className="skeleton hidden h-4 w-[56%] rounded md:block" />
        </div>
      </div>
    </div>
  )
}
