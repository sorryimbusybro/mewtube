import type { VideoSort, VideoWithChannel } from '@/types'
import { useVideos, type UseVideosResult } from '@/features/videos'

/** Build the canonical results URL used by the header and mobile search bars. */
export function buildResultsPath(query: string): string {
  return `/results?search_query=${encodeURIComponent(query.trim())}`
}

/** True when every word in the query appears in the video, tags or channel name. */
export function matchesVideoQuery(video: VideoWithChannel, query: string): boolean {
  const terms = query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (terms.length === 0) return true
  const haystack =
    `${video.title} ${video.description} ${video.tags.join(' ')} ${video.channel.name} ${video.category_id}`.toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

/** Sort a copy of the list: "views" = most popular first, anything else = newest first. */
export function sortVideoList(videos: VideoWithChannel[], sort: VideoSort): VideoWithChannel[] {
  const list = [...videos]
  if (sort === 'views') {
    return list.sort((a, b) => b.views_count - a.views_count)
  }
  return list.sort(
    (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime(),
  )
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
