import { Link } from 'react-router-dom'
import { ListVideo, Trash2, X } from 'lucide-react'
import type { VideoWithChannel } from '@/types'
import { formatDuration } from '@/lib/format'

interface QueuePanelProps {
  videos: VideoWithChannel[]
  currentId?: string
  onRemove: (videoId: string) => void
  onClear: () => void
}

/** Queue drawer shown on the watch page. Plays the next video when one ends. */
export function QueuePanel({ videos, currentId, onRemove, onClear }: QueuePanelProps) {
  if (videos.length === 0) return null
  return (
    <section
      aria-label="Queue"
      data-testid="queue-panel"
      className="border-divider bg-elevated mb-4 rounded-xl border p-2"
    >
      <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-2">
        <h2 className="text-text flex items-center gap-2 text-sm font-medium">
          <ListVideo size={18} aria-hidden="true" />
          Queue ({videos.length})
        </h2>
        <button
          type="button"
          onClick={onClear}
          data-testid="queue-clear"
          className="text-text-secondary hover:text-text inline-flex h-7 items-center gap-1 rounded-full px-2 text-xs font-medium"
        >
          <Trash2 size={14} aria-hidden="true" />
          Clear
        </button>
      </div>
      <ul className="flex max-h-64 flex-col overflow-y-auto">
        {videos.map((video, index) => (
          <li key={video.id} className="group flex items-center gap-2 rounded-lg hover:bg-hover">
            <Link
              to={`/watch?v=${encodeURIComponent(video.id)}`}
              data-testid="queue-item"
              className="flex min-w-0 flex-1 items-center gap-2 p-1.5"
            >
              <span className="text-text-secondary w-4 shrink-0 text-center text-xs tabular-nums">
                {index + 1}
              </span>
              <span className="bg-chip relative aspect-video w-20 shrink-0 overflow-hidden rounded-md">
                <img
                  src={video.thumbnail_url}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute right-0.5 bottom-0.5 rounded bg-black/80 px-0.5 text-[10px] leading-3 text-white tabular-nums">
                  {formatDuration(video.duration_seconds)}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-text line-clamp-2 text-xs leading-4 font-medium">
                  {video.title}
                </span>
                <span className="text-text-secondary block truncate text-[11px]">
                  {video.channel.name}
                  {video.id === currentId ? ' · Now playing' : ''}
                </span>
              </span>
            </Link>
            <button
              type="button"
              aria-label={`Remove ${video.title} from queue`}
              data-testid="queue-remove"
              onClick={() => onRemove(video.id)}
              className="text-text hover:bg-hover mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
