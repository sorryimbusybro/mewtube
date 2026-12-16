import { useState, type ReactNode } from 'react'
import type { VideoWithChannel } from '@/types'
import { getHiddenVideoIds } from '@/features/videos/prefs'
import { VideoCard } from './VideoCard'
import { VideoCardSkeleton } from './VideoCardSkeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { VideoOff } from 'lucide-react'

interface VideoGridProps {
  videos: VideoWithChannel[]
  loading?: boolean
  skeletonCount?: number
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
}

/**
 * Responsive YouTube-style grid: 1 column on mobile, 2 at sm, 3 at lg, 4 at 2xl.
 * Shows skeletons while loading and a friendly empty state when there is nothing to show.
 * Videos marked "Not interested" stay hidden in this browser.
 */
export function VideoGrid({
  videos,
  loading = false,
  skeletonCount = 12,
  emptyTitle = 'No videos here yet',
  emptyDescription = 'Try another category or search for something else.',
  emptyAction,
}: VideoGridProps) {
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => getHiddenVideoIds())
  const visible = videos.filter((video) => !hiddenIds.includes(video.id))

  if (loading) {
    return (
      <div
        data-testid="video-grid-loading"
        aria-busy="true"
        aria-label="Loading videos"
        className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-10 2xl:grid-cols-4"
      >
        {Array.from({ length: skeletonCount }, (_, index) => (
          <VideoCardSkeleton key={index} />
        ))}
      </div>
    )
  }

  if (visible.length === 0) {
    return (
      <EmptyState
        icon={<VideoOff size={44} strokeWidth={1.5} aria-hidden="true" />}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    )
  }

  return (
    <div
      data-testid="video-grid"
      className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-10 2xl:grid-cols-4"
    >
      {visible.map((video) => (
        <VideoCard
          key={video.id}
          video={video}
          onHidden={(id) => setHiddenIds((ids) => (ids.includes(id) ? ids : [...ids, id]))}
        />
      ))}
    </div>
  )
}
