import { useCallback, useEffect, useMemo, useState } from 'react'
import { WifiOff } from 'lucide-react'
import type { Category } from '@/types'
import { repository } from '@/lib/data'
import { useVideos } from '@/features/videos'
import { CategoryChips } from '@/components/video/CategoryChips'
import { VideoGrid } from '@/components/video/VideoGrid'
import { EmptyState } from '@/components/ui/EmptyState'

/** Extra topic chips after the database categories, like YouTube's longer topics row. */
const TOPIC_CHIPS: { id: string; name: string; terms: string[] }[] = [
  {
    id: 'topic-animation',
    name: 'Animation',
    terms: ['animation', 'animated', 'open movie', 'short film'],
  },
  {
    id: 'topic-fitness',
    name: 'Fitness',
    terms: ['fitness', 'running', 'training', '5k', 'sports'],
  },
  {
    id: 'topic-nature',
    name: 'Nature',
    terms: ['nature', 'ocean', 'jellyfish', 'biology', 'climate'],
  },
  {
    id: 'topic-study',
    name: 'Study',
    terms: ['study', 'focus', 'piano', 'learning', 'history'],
  },
  {
    id: 'topic-food',
    name: 'Food',
    terms: ['pasta', 'ramen', 'cooking', 'recipe', 'kitchen', 'food'],
  },
  {
    id: 'topic-webdev',
    name: 'Web development',
    terms: ['web development', 'javascript', 'react', 'typescript', 'frontend', 'performance'],
  },
  {
    id: 'topic-film',
    name: 'Film',
    terms: ['film', 'short film', 'open movie', 'sci-fi', 'vfx'],
  },
  {
    id: 'topic-gaming',
    name: 'Indie games',
    terms: ['indie', 'game dev', 'game jam', 'speedrun', 'boss fight'],
  },
]

/** Home feed: sticky 56px category bar + responsive video grid. */
export function HomePage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [chipsLoading, setChipsLoading] = useState(true)
  const [activeChip, setActiveChip] = useState('all')

  const { videos, loading, error, reload } = useVideos({ sort: 'newest', limit: 48 })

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

  const chips = useMemo(
    () => [...categories.map(({ id, name }) => ({ id, name })), ...TOPIC_CHIPS.map(({ id, name }) => ({ id, name }))],
    [categories],
  )

  const visibleVideos = useMemo(() => {
    if (activeChip === 'all') return videos
    const topic = TOPIC_CHIPS.find((chip) => chip.id === activeChip)
    if (topic) {
      return videos.filter((video) => {
        const haystack = `${video.title} ${video.description} ${video.tags.join(' ')}`.toLowerCase()
        return topic.terms.some((term) => haystack.includes(term))
      })
    }
    return videos.filter((video) => video.category_id === activeChip)
  }, [videos, activeChip])

  const handleSelect = useCallback((chipId: string) => {
    setActiveChip(chipId)
    window.scrollTo({ top: 0 })
  }, [])

  const activeName = chips.find((chip) => chip.id === activeChip)?.name ?? 'this category'

  return (
    <div className="mx-auto w-full max-w-[2200px] px-4">
      <CategoryChips
        categories={chips}
        activeId={activeChip}
        onSelect={handleSelect}
        loading={chipsLoading}
        sticky
      />

      <div className="pt-4 pb-10 sm:pt-6">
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
            videos={visibleVideos}
            loading={loading}
            skeletonCount={12}
            emptyTitle={`No videos in ${activeName} yet`}
            emptyDescription="Try another topic, or check back soon for new uploads."
            emptyAction={
              activeChip !== 'all' ? (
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
