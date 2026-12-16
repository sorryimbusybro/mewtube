import { useVideos, type UseVideosResult } from '@/features/videos'

/** Build the canonical results URL used by the header and mobile search bars. */
export function buildResultsPath(query: string): string {
  return `/results?search_query=${encodeURIComponent(query.trim())}`
}

/**
 * Search videos for the `search_query` value from `/results`.
 * Empty queries are skipped so the page can show its prompt instead.
 */
export function useVideoSearch(query: string): UseVideosResult {
  return useVideos(
    { query, sort: 'relevance', limit: 48 },
    {
      enabled: query.trim().length > 0,
      fallbackError: 'Search is not available right now. Check your connection and try again.',
    },
  )
}
