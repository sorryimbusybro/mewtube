import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, WifiOff } from 'lucide-react'
import { formatCompactNumber } from '@/lib/format'
import { buildResultsPath, useVideoSearch } from '@/features/search'
import { VideoGrid } from '@/components/video/VideoGrid'
import { EmptyState } from '@/components/ui/EmptyState'

/** Search results page: /results?search_query=... */
export function ResultsPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const query = (searchParams.get('search_query') ?? '').trim()

  const { videos, loading, error, reload } = useVideoSearch(query)
  const [mobileQuery, setMobileQuery] = useState(query)

  useEffect(() => {
    setMobileQuery(query)
  }, [query])

  const submitMobileSearch = (event: FormEvent) => {
    event.preventDefault()
    const next = mobileQuery.trim()
    if (!next) return
    navigate(buildResultsPath(next), { replace: true })
  }

  return (
    <div className="mx-auto w-full max-w-[1100px] px-3 py-3 sm:px-4 lg:px-6 lg:py-5">
      {/* Mobile search bar (the desktop one lives in the header) */}
      <form onSubmit={submitMobileSearch} role="search" className="mb-4 flex items-center gap-2 md:hidden">
        <div className="border-border bg-search focus-within:border-link flex h-10 min-w-0 flex-1 items-center rounded-full border px-4">
          <input
            type="search"
            value={mobileQuery}
            onChange={(event) => setMobileQuery(event.target.value)}
            placeholder="Search Mewtube"
            aria-label="Search"
            autoFocus={!query}
            data-testid="mobile-search-input"
            className="text-text placeholder:text-text-secondary h-full w-full min-w-0 bg-transparent text-base outline-none [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        <button
          type="submit"
          aria-label="Search"
          className="bg-chip hover:bg-chip-hover text-text flex size-10 shrink-0 items-center justify-center rounded-full"
        >
          <Search size={20} />
        </button>
      </form>

      {!query ? (
        <EmptyState
          icon={<Search size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Search Mewtube"
          description="Type in the search bar to find videos, channels and topics."
        />
      ) : error ? (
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
        <>
          {!loading && (
            <p data-testid="results-summary" className="text-text-secondary mb-4 text-sm">
              About {formatCompactNumber(videos.length)}{' '}
              {videos.length === 1 ? 'result' : 'results'} for{' '}
              <span className="text-text font-medium">“{query}”</span>
            </p>
          )}
          <VideoGrid
            videos={videos}
            loading={loading}
            skeletonCount={8}
            emptyTitle={`No results found for “${query}”`}
            emptyDescription="Try different keywords, or check your spelling."
            emptyAction={
              <button
                type="button"
                onClick={() => navigate('/')}
                className="bg-chip hover:bg-chip-hover text-text h-9 rounded-full px-4 text-sm font-medium"
              >
                Back to Home
              </button>
            }
          />
          {!loading && videos.length > 0 && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                disabled
                title="Pagination arrives with the full catalog in a later piece"
                className="border-border text-text-secondary h-9 rounded-full border px-5 text-sm font-medium opacity-70"
              >
                More results
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
