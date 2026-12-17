import { Link } from 'react-router-dom'
import type { VideoWithChannel } from '@/types'
import { formatViews, timeAgo } from '@/lib/format'
import { useVideoActions } from '@/features/videos/useVideoActions'
import { Avatar } from '@/components/ui/Avatar'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { VideoMenu } from './VideoMenu'
import { VideoThumbnail } from './VideoThumbnail'

interface VideoCardProps {
  video: VideoWithChannel
  /** 0-100 watched progress from history, if any. */
  progressPercent?: number
  /** Notifies the parent when Watch later state changes (optional). */
  onWatchLaterChange?: (videoId: string, saved: boolean) => void
  /** Notifies the parent when the user hides the video or its channel. */
  onHidden?: (videoId: string, channelId?: string) => void
}

/**
 * YouTube-style home grid card:
 * 16:9 thumbnail with duration badge and watched bar, 36px avatar, 2-line
 * title, channel + verified badge, views + age, and a three-dot menu.
 */
export function VideoCard({ video, progressPercent, onWatchLaterChange, onHidden }: VideoCardProps) {
  const actions = useVideoActions(
    video,
    onWatchLaterChange ? (saved) => onWatchLaterChange(video.id, saved) : undefined,
    onHidden,
  )
  const watchUrl = `/watch?v=${encodeURIComponent(video.id)}`
  const channelUrl = `/channel/${encodeURIComponent(video.channel_id)}`

  return (
    <article data-testid="video-card" data-video-id={video.id} className="group min-w-0">
      <VideoThumbnail
        video={video}
        saved={actions.saved}
        onToggleWatchLater={() => void actions.toggleWatchLater()}
        onAddToQueue={actions.addToQueue}
        progressPercent={progressPercent}
      />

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
          <div className="flex items-start gap-1">
            <Link
              to={watchUrl}
              data-testid="video-title-link"
              className="text-text line-clamp-2 min-w-0 flex-1 text-[15px] leading-[22px] font-medium sm:text-base"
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
          <Link
            to={channelUrl}
            className="text-text-secondary hover:text-text mt-0.5 flex w-fit max-w-full items-center gap-1 text-[13px] leading-5"
          >
            <span className="truncate">{video.channel.name}</span>
            {video.channel.is_verified && <VerifiedBadge />}
          </Link>
          <p className="text-text-secondary text-[13px] leading-5">
            {formatViews(video.views_count)} • {timeAgo(video.published_at)}
          </p>
        </div>
      </div>
    </article>
  )
}
