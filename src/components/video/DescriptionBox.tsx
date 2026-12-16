import { useState } from 'react'
import type { VideoWithChannel } from '@/types'
import { formatFullDate, formatViews, timeAgo } from '@/lib/format'

/** Collapsible description box under the watch page action row. */
export function DescriptionBox({ video }: { video: VideoWithChannel }) {
  const [expanded, setExpanded] = useState(false)
  // Start expanded when there is little text, so "Show more" is never pointless.
  const isShort = video.description.length <= 150 && video.tags.length === 0
  const open = expanded || isShort

  return (
    <div
      data-testid="description-box"
      className="bg-chip text-text hover:bg-chip-hover rounded-xl p-3 text-sm leading-5 transition-colors"
    >
      <div className="flex flex-wrap items-center gap-x-2 font-medium">
        <span>{formatViews(video.views_count)}</span>
        <span>{timeAgo(video.published_at)}</span>
        {open &&
          video.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="text-link">
              #{tag.replace(/\s+/g, '')}
            </span>
          ))}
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
          {open ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  )
}
