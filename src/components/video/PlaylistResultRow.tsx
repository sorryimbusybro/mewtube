import { Link } from 'react-router-dom'
import { ListVideo, Play } from 'lucide-react'
import type { PlaylistWithVideos } from '@/types'

interface PlaylistResultRowProps {
  playlist: PlaylistWithVideos
}

/**
 * Playlist result row for the Playlists filter on /results:
 * stacked thumbnail look, play overlay, item count badge, title and count.
 */
export function PlaylistResultRow({ playlist }: PlaylistResultRowProps) {
  const count = playlist.videos.length
  const cover = playlist.videos[0]?.thumbnail_url
  const href =
    playlist.id === 'WL' || playlist.id === 'LL'
      ? `/playlist?list=${playlist.id}`
      : `/playlist/${encodeURIComponent(playlist.id)}`

  return (
    <article data-testid="playlist-result-row" data-playlist-id={playlist.id} className="flex min-w-0 flex-col gap-3 md:flex-row md:gap-4">
      <div className="relative w-full shrink-0 pb-2 pr-2 md:w-[368px]">
        <span aria-hidden="true" className="bg-chip absolute top-2 right-0 bottom-0 left-2 rounded-xl" />
        <span
          aria-hidden="true"
          className="bg-chip-hover/80 absolute top-1 right-1 bottom-1 left-1 rounded-xl"
        />
        <Link
          to={href}
          tabIndex={-1}
          aria-label={playlist.title}
          className="bg-chip group relative block aspect-video overflow-hidden rounded-xl"
        >
          {cover ? (
            <img
              src={cover}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-text-secondary flex h-full w-full items-center justify-center">
              <ListVideo size={40} strokeWidth={1.5} aria-hidden="true" />
            </span>
          )}
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/40"
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white"
          >
            <Play size={24} fill="currentColor" />
          </span>
          <span className="absolute right-1 bottom-1 flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 text-xs leading-4 font-medium text-white">
            <ListVideo size={14} aria-hidden="true" />
            {count}
          </span>
        </Link>
      </div>

      <div className="min-w-0 flex-1 md:pt-0.5">
        <Link to={href} className="text-text line-clamp-2 text-base leading-[22px] font-medium md:text-lg md:leading-6">
          {playlist.title}
        </Link>
        <p className="text-text-secondary mt-0.5 text-xs leading-5 md:mt-1 md:text-sm">
          Playlist • {count} {count === 1 ? 'video' : 'videos'}
        </p>
        {playlist.description && (
          <p className="text-text-secondary mt-1 line-clamp-2 text-xs leading-5 md:mt-2 md:text-sm">
            {playlist.description}
          </p>
        )}
      </div>
    </article>
  )
}

/** Loading placeholder for a playlist result row. */
export function PlaylistRowSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3 md:flex-row md:gap-4">
      <div className="skeleton aspect-video w-full shrink-0 rounded-xl md:w-[360px]" />
      <div className="min-w-0 flex-1 space-y-2 md:pt-0.5">
        <div className="skeleton h-5 w-[80%] rounded md:h-6" />
        <div className="skeleton h-4 w-40 rounded" />
        <div className="skeleton hidden h-4 w-[65%] rounded md:block" />
      </div>
    </div>
  )
}
