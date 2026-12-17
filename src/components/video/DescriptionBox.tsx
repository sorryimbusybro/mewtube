import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { VideoWithChannel } from '@/types'
import { formatDuration, formatFullDate, formatViews, timeAgo } from '@/lib/format'

interface DescriptionBoxProps {
  video: VideoWithChannel
  /** Optional related/shorts strip shown inside the description box. */
  related?: VideoWithChannel[]
}

/** Collapsible YouTube-style description box under the watch page action row. */
export function DescriptionBox({ video, related = [] }: DescriptionBoxProps) {
  const [expanded, setExpanded] = useState(false)
  const strip = related.slice(0, 4)
  const isShort = video.description.length <= 120 && video.tags.length === 0 && strip.length === 0
  const open = expanded || isShort

  return (
    <div
      data-testid="description-box"
      className="bg-chip text-text rounded-xl p-3 text-sm leading-5"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
        <span>{formatViews(video.views_count)}</span>
        <span>{timeAgo(video.published_at)}</span>
        <span className="text-text-secondary" aria-hidden="true">
          •
        </span>
        <span data-testid="description-hashtags" className="flex flex-wrap items-center gap-x-1.5">
          {video.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="text-link">
              #{tag.replace(/\s+/g, '')}
            </span>
          ))}
        </span>
      </div>

      <p
        data-testid="description-text"
        className={`mt-1 whitespace-pre-line ${open ? '' : 'line-clamp-2'}`}
      >
        {video.description}
      </p>

      {open && (
        <p className="text-text-secondary mt-3 text-xs">
          Published {formatFullDate(video.published_at)} · Category: {video.category_id}
        </p>
      )}

      {!isShort && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={open}
          data-testid="description-toggle"
          className="text-text mt-2 text-sm font-medium hover:opacity-80"
        >
          {open ? 'Show less' : '...more'}
        </button>
      )}

      {strip.length > 0 && (
        <div data-testid="description-related-strip" className="border-divider mt-3 border-t pt-3">
          <p className="text-text mb-2 text-sm font-medium">
            {strip.some((item) => item.is_short) ? 'Shorts' : 'Related'}
          </p>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {strip.map((item) => (
              <Link
                key={item.id}
                to={`/watch?v=${encodeURIComponent(item.id)}`}
                className="group w-36 shrink-0"
              >
                <span className="bg-bg relative block aspect-video overflow-hidden rounded-lg">
                  <img
                    src={item.thumbnail_url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 py-0.5 text-[11px] leading-3 font-medium text-white tabular-nums">
                    {formatDuration(item.duration_seconds)}
                  </span>
                </span>
                <span className="text-text mt-1.5 line-clamp-2 text-xs leading-4 font-medium">
                  {item.title}
                </span>
                <span className="text-text-secondary mt-0.5 block truncate text-[11px]">
                  {item.channel.name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
