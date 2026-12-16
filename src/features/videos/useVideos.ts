import { useCallback, useEffect, useState } from 'react'
import type { VideoQuery, VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'

export interface UseVideosResult {
  videos: VideoWithChannel[]
  loading: boolean
  error: string | null
  /** Re-run the same query (used by "Try again" buttons). */
  reload: () => void
}

export interface UseVideosOptions {
  /** When false the query is skipped and the list stays empty (for example an empty search). */
  enabled?: boolean
  fallbackError?: string
}

/**
 * Loads a list of videos for any VideoQuery (category feed, channel, search).
 * Pass the query inline; it is compared by value, so a new object with the
 * same fields does not trigger another request.
 *
 *   const { videos, loading, error, reload } = useVideos({ categoryId: 'music', limit: 48 })
 */
export function useVideos(
  query: VideoQuery,
  options: UseVideosOptions = {},
): UseVideosResult {
  const {
    enabled = true,
    fallbackError = 'Could not load videos. Check your connection and try again.',
  } = options
  const [videos, setVideos] = useState<VideoWithChannel[]>([])
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  // Compare queries by value so inline object literals are safe to pass.
  const queryKey = JSON.stringify(query)

  useEffect(() => {
    if (!enabled) {
      setVideos([])
      setLoading(false)
      setError(null)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    repository
      .listVideos(JSON.parse(queryKey) as VideoQuery)
      .then((list) => {
        if (cancelled) return
        setVideos(list)
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setVideos([])
        setError(fallbackError)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [queryKey, enabled, reloadKey, fallbackError])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  return { videos, loading, error, reload }
}
