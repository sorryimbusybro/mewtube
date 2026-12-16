import { useCallback, useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'
import type { Category } from '@/types'
import { repository } from '@/lib/data'
import { useVideos } from '@/features/videos'
import { CategoryChips } from '@/components/video/CategoryChips'
import { VideoGrid } from '@/components/video/VideoGrid'
import { EmptyState } from '@/components/ui/EmptyState'

/** Home feed: sticky category chips + responsive video grid. */
export function HomePage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [chipsLoading, setChipsLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('all')

  const { videos, loading, error, reload } = useVideos({
    categoryId: activeCategory,
    sort: activeCategory === 'all' ? 'relevance' : 'newest',
    limit: 48,
  })

  useEffect(() => {
    let cancelled = false
    repository
      .listCategories()
      .then((list) => {
        if (!cancelled) {
          setCategories(list)
          setChipsLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) setChipsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleSelect = useCallback((categoryId: string) => {
    setActiveCategory(categoryId)
    window.scrollTo({ top: 0 })
  }, [])

  return (
    <div className="mx-auto w-full max-w-[2200px] px-3 sm:px-4 lg:px-6">
      <CategoryChips
        categories={categories}
        activeId={activeCategory}
        onSelect={handleSelect}
        loading={chipsLoading}
        sticky
      />

      <div className="pt-1 pb-10">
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
            emptyTitle="No videos in this category yet"
            emptyDescription="Try another category, or check back soon for new uploads."
            emptyAction={
              activeCategory !== 'all' ? (
                <button
                  type="button"
                  onClick={() => handleSelect('all')}
                  className="bg-chip hover:bg-chip-hover text-text h-9 rounded-full px-4 text-sm font-medium"
                >
                  Show all videos
                </button>
              ) : undefined
            }
          />
        )}
      </div>
    </div>
  )
}
