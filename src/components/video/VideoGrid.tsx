import { useState, type ReactNode } from 'react'
import type { VideoWithChannel } from '@/types'
import { getHiddenChannelIds, getHiddenVideoIds } from '@/features/videos/prefs'
import { useWatchProgress } from '@/features/videos/useWatchProgress'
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
 * YouTube-style responsive home grid.
 * Columns come from the available width, so the grid follows the sidebar:
 * 4 at 1440px with the 240px sidebar, 5 when it is the 72px rail or on wide
 * screens, 3 with the expanded sidebar from 1024px, 2 around 600px, and
 * 1 full-width card on phones. The 232px minimum keeps three columns beside
 * the 240px sidebar at 1024px once the scrollbar is accounted for.
 */
export const VIDEO_GRID_CLASS =
  'grid grid-cols-1 gap-x-4 gap-y-10 min-[600px]:grid-cols-[repeat(auto-fill,minmax(min(100%,232px),1fr))]'

export function VideoGrid({
  videos,
  loading = false,
  skeletonCount = 12,
  emptyTitle = 'No videos here yet',
  emptyDescription = 'Try another category or search for something else.',
  emptyAction,
}: VideoGridProps) {
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => getHiddenVideoIds())
  const [hiddenChannels, setHiddenChannels] = useState<string[]>(() => getHiddenChannelIds())
  const progress = useWatchProgress()
  const visible = videos.filter(
    (video) => !hiddenIds.includes(video.id) && !hiddenChannels.includes(video.channel_id),
  )

  const handleHidden = (videoId: string, channelId?: string) => {
    setHiddenIds((ids) => (ids.includes(videoId) ? ids : [...ids, videoId]))
    if (channelId) {
      setHiddenChannels((ids) => (ids.includes(channelId) ? ids : [...ids, channelId]))
    }
  }

  if (loading) {
    return (
      <div
        data-testid="video-grid-loading"
        aria-busy="true"
        aria-label="Loading videos"
        className={VIDEO_GRID_CLASS}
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
    <div data-testid="video-grid" className={VIDEO_GRID_CLASS}>
      {visible.map((video) => (
        <VideoCard
          key={video.id}
          video={video}
          progressPercent={progress[video.id]}
          onHidden={handleHidden}
        />
      ))}
    </div>
  )
}
