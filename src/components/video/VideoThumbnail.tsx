import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, ListPlus, Play } from 'lucide-react'
import type { VideoWithChannel } from '@/types'
import { formatDuration } from '@/lib/format'
import { useMediaQuery } from '@/hooks/useMediaQuery'

interface VideoThumbnailProps {
  video: VideoWithChannel
  saved: boolean
  onToggleWatchLater: () => void
  onAddToQueue: () => void
  /** 0-100 watched progress; shows the thin red bar at the bottom. */
  progressPercent?: number
  className?: string
}

/**
 * Shared 16:9 thumbnail for home cards and search result rows.
 * Hover (desktop): darkens, shows a play overlay and the Watch later / Add to
 * queue buttons, and starts a muted looping preview after a short delay.
 */
export function VideoThumbnail({
  video,
  saved,
  onToggleWatchLater,
  onAddToQueue,
  progressPercent = 0,
  className = '',
}: VideoThumbnailProps) {
  const watchUrl = `/watch?v=${encodeURIComponent(video.id)}`
  const hoverCapable = useMediaQuery('(hover: hover) and (pointer: fine)')
  const [previewing, setPreviewing] = useState(false)
  const timerRef = useRef<number | null>(null)
  const progress = Math.max(0, Math.min(100, progressPercent))

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  useEffect(() => clearTimer, [])

  const handleEnter = () => {
    if (!hoverCapable || !video.video_url) return
    clearTimer()
    timerRef.current = window.setTimeout(() => setPreviewing(true), 550)
  }

  const handleLeave = () => {
    clearTimer()
    setPreviewing(false)
  }

  return (
    <div
      className={`relative ${className}`}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      <Link
        to={watchUrl}
        aria-label={video.title}
        data-testid="video-thumbnail-link"
        className="bg-chip relative block aspect-video w-full overflow-hidden rounded-xl"
      >
        <img
          src={video.thumbnail_url}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover"
        />
        {previewing && (
          <video
            src={video.video_url}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            data-testid="video-preview"
            onError={() => setPreviewing(false)}
            className="animate-fade-in absolute inset-0 h-full w-full object-cover"
          />
        )}
        <span
          className={`pointer-events-none absolute right-1 bottom-1 rounded-[4px] bg-black/80 px-1 py-0.5 text-xs leading-[14px] font-medium text-white tabular-nums transition-opacity duration-150 md:group-hover:opacity-0`}
        >
          {formatDuration(video.duration_seconds)}
        </span>
        {(video.visibility ?? 'public') !== 'public' && (
          <span className="absolute top-1.5 left-1.5 z-10 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white capitalize">
            {video.visibility}
          </span>
        )}
      </Link>

      {/* Desktop hover overlay. The overlay lets clicks pass through to the link;
          only the quick action buttons take pointer events, and only when visible. */}
      <div
        data-testid="video-thumbnail-overlay"
        className="pointer-events-none absolute inset-0 hidden rounded-xl opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 md:block"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-xl bg-gradient-to-t from-black/60 via-black/10 to-black/35"
        />
        <span
          aria-hidden="true"
          className={`absolute top-1/2 left-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition-opacity duration-150 ${
            previewing ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <Play size={24} fill="currentColor" aria-hidden="true" />
        </span>
        <div className="absolute top-2 right-2 flex gap-1">
          <button
            type="button"
            aria-label={saved ? 'Remove from Watch later' : 'Save to Watch later'}
            title={saved ? 'Remove from Watch later' : 'Watch later'}
            data-testid="quick-watch-later"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              onToggleWatchLater()
            }}
            className="pointer-events-auto invisible flex size-9 items-center justify-center rounded-full bg-black/80 text-white transition-colors hover:bg-black group-focus-within:visible group-hover:visible"
          >
            <Clock size={20} aria-hidden="true" className={saved ? 'fill-current' : ''} />
          </button>
          <button
            type="button"
            aria-label="Add to queue"
            title="Add to queue"
            data-testid="quick-add-queue"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              onAddToQueue()
            }}
            className="pointer-events-auto invisible flex size-9 items-center justify-center rounded-full bg-black/80 text-white transition-colors hover:bg-black group-focus-within:visible group-hover:visible"
          >
            <ListPlus size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      {progress > 0 && (
        <span
          aria-hidden="true"
          data-testid="video-progress"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 overflow-hidden rounded-b-xl bg-black/40"
        >
          <span className="bg-accent block h-full" style={{ width: `${progress}%` }} />
        </span>
      )}
    </div>
  )
}
