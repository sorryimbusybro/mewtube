import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { VideoWithChannel } from '@/types'
import { formatDuration, formatViews, timeAgo } from '@/lib/format'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { getHiddenVideoIds } from '@/features/videos/prefs'
import { VideoMenu } from './VideoMenu'

export type RecommendationFilter = 'all' | 'channel' | 'related' | 'topic'

interface UpNextListProps {
  videos: VideoWithChannel[]
  loading?: boolean
  autoplay: boolean
  onAutoplayChange: (value: boolean) => void
  /** Two-column layout used in theater mode on wide screens. */
  columns?: boolean
  filter?: RecommendationFilter
  onFilterChange?: (filter: RecommendationFilter) => void
  /** Current video topic label for the fourth chip (for example "Music"). */
  topicLabel?: string
}

export function UpNextItem({ video }: { video: VideoWithChannel }) {
  const [hidden, setHidden] = useState(() => getHiddenVideoIds().includes(video.id))
  if (hidden) return null
  return (
    <div className="group relative flex gap-2 rounded-xl">
      <Link
        to={`/watch?v=${encodeURIComponent(video.id)}`}
        data-testid="up-next-item"
        className="hover:bg-hover flex min-w-0 flex-1 gap-2 rounded-xl p-2 transition-colors xl:-mx-2"
      >
        <div className="bg-chip relative aspect-video w-[160px] shrink-0 overflow-hidden rounded-lg sm:w-[168px]">
          <img
            src={video.thumbnail_url}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="h-full w-full object-cover"
          />
          <span className="absolute right-1 bottom-1 rounded-[4px] bg-black/80 px-1 py-0.5 text-xs leading-[14px] font-medium text-white tabular-nums">
            {formatDuration(video.duration_seconds)}
          </span>
        </div>
        <div className="min-w-0 flex-1 pr-6">
          <h3 className="text-text line-clamp-2 text-sm leading-5 font-medium">{video.title}</h3>
          <p className="text-text-secondary mt-1 flex items-center gap-1 text-xs leading-4">
            <span className="truncate">{video.channel.name}</span>
            {video.channel.is_verified && <VerifiedBadge size={12} />}
          </p>
          <p className="text-text-secondary text-xs leading-4">
            {formatViews(video.views_count)} • {timeAgo(video.published_at)}
          </p>
        </div>
      </Link>
      <div className="absolute top-2 right-1">
        <VideoMenu video={video} onHidden={() => setHidden(true)} alwaysVisible />
      </div>
    </div>
  )
}

function UpNextSkeleton() {
  return (
    <div className="flex gap-2 p-2" aria-hidden="true">
      <div className="skeleton aspect-video w-[160px] shrink-0 rounded-lg sm:w-[168px]" />
      <div className="min-w-0 flex-1 space-y-2 py-1">
        <div className="skeleton h-3.5 w-full rounded" />
        <div className="skeleton h-3.5 w-3/4 rounded" />
        <div className="skeleton h-3 w-1/2 rounded" />
      </div>
    </div>
  )
}

/** Watch-page recommendations: filter chips, Up next header and horizontal cards. */
export function UpNextList({
  videos,
  loading = false,
  autoplay,
  onAutoplayChange,
  columns = false,
  filter = 'all',
  onFilterChange,
  topicLabel = 'This topic',
}: UpNextListProps) {
  const chips: { id: RecommendationFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'channel', label: 'From the channel' },
    { id: 'related', label: 'Related' },
    { id: 'topic', label: topicLabel },
  ]

  return (
    <section aria-label="Up next" data-testid="up-next" className="min-w-0">
      {onFilterChange && (
        <div
          role="tablist"
          aria-label="Recommendation filters"
          data-testid="up-next-chips"
          className="no-scrollbar -mx-3 mb-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:px-0"
        >
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              role="tab"
              aria-selected={filter === chip.id}
              data-testid={`up-next-chip-${chip.id}`}
              onClick={() => onFilterChange(chip.id)}
              className={`h-8 shrink-0 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors ${
                filter === chip.id
                  ? 'bg-chip-active text-chip-active-text'
                  : 'bg-chip text-text hover:bg-chip-hover'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      <div className="mb-2 flex items-center justify-between gap-4">
        <h2 className="text-text text-base font-medium">Up next</h2>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <span className="text-text">Autoplay</span>
          <button
            type="button"
            role="switch"
            aria-checked={autoplay}
            aria-label="Autoplay"
            data-testid="autoplay-toggle"
            onClick={() => onAutoplayChange(!autoplay)}
            className={`relative h-3.5 w-9 shrink-0 rounded-full transition-colors duration-150 ${
              autoplay ? 'bg-link' : 'bg-chip-hover'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute top-1/2 left-0 size-4 -translate-y-1/2 rounded-full bg-white shadow transition-transform duration-150 ${
                autoplay ? 'translate-x-[18px]' : 'translate-x-0.5'
              }`}
            />
          </button>
        </label>
      </div>

      {loading ? (
        <div className="flex flex-col">
          {Array.from({ length: 8 }, (_, index) => (
            <UpNextSkeleton key={index} />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <p data-testid="up-next-empty" className="text-text-secondary px-2 py-6 text-sm">
          No recommendations in this filter.
        </p>
      ) : (
        <div className={columns ? 'grid gap-x-4 sm:grid-cols-2' : 'flex flex-col'}>
          {videos.map((video) => (
            <UpNextItem key={video.id} video={video} />
          ))}
        </div>
      )}
    </section>
  )
}
