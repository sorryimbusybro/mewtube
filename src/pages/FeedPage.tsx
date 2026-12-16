import { useParams } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import { CATEGORY_FEEDS } from '@/components/layout/navItems'
import { useVideos } from '@/features/videos'
import { VideoGrid } from '@/components/video/VideoGrid'
import { EmptyState } from '@/components/ui/EmptyState'
import { ComingSoonPage } from './ComingSoonPage'
import { HistoryPage } from './HistoryPage'
import { NotificationsPage } from './NotificationsPage'
import { PlaylistsPage } from './PlaylistsPage'
import { SubscriptionsPage } from './SubscriptionsPage'
import { YouPage } from './YouPage'

function CategoryFeed({ section }: { section: string }) {
  const feed = CATEGORY_FEEDS[section]
  const { videos, loading, error, reload } = useVideos(
    { categoryId: feed.categoryId, sort: feed.sort, limit: 48 },
    { fallbackError: 'Could not load this feed. Check your connection and try again.' },
  )

  return (
    <div className="mx-auto w-full max-w-[2200px] px-3 pt-4 pb-10 sm:px-4 lg:px-6">
      <h1 className="text-text mb-5 text-2xl leading-8 font-bold">{feed.title}</h1>
      {error ? (
        <EmptyState
          icon={<WifiOff size={44} strokeWidth={1.5} aria-hidden="true" />}
          title="Something went wrong"
          description={error}
          action={
            <button
              type="button"
              onClick={reload}
              className="bg-chip hover:bg-chip-hover text-text h-9 rounded-full px-4 text-sm font-medium"
            >
              Try again
            </button>
          }
        />
      ) : (
        <VideoGrid
          videos={videos}
          loading={loading}
          skeletonCount={12}
          emptyTitle={`Nothing in ${feed.title} yet`}
          emptyDescription="New videos land here as they are published."
        />
      )}
    </div>
  )
}

/** /feed/:section — category feeds plus the subscriptions, You, history, playlists and notifications pages. */
export function FeedPage() {
  const { section = '' } = useParams()
  if (section in CATEGORY_FEEDS) {
    return <CategoryFeed key={section} section={section} />
  }
  if (section === 'subscriptions') return <SubscriptionsPage />
  if (section === 'you') return <YouPage />
  if (section === 'history') return <HistoryPage />
  if (section === 'playlists') return <PlaylistsPage />
  if (section === 'notifications') return <NotificationsPage />
  return <ComingSoonPage preset={section} />
}
