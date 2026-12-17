import { useEffect, useState } from 'react'
import { repository } from '@/lib/data'
import { useAuth } from '@/features/auth/auth-context'

/**
 * Map of video id -> watched percent (0-100) from the signed-in user's history.
 * Used for the thin red progress bar at the bottom of thumbnails.
 */
export function useWatchProgress(): Record<string, number> {
  const { user } = useAuth()
  const [progress, setProgress] = useState<Record<string, number>>({})
  const userId = user?.id ?? null

  useEffect(() => {
    if (!userId) {
      setProgress({})
      return
    }
    let cancelled = false
    repository
      .listWatchHistory(userId, 100)
      .then((entries) => {
        if (cancelled) return
        const next: Record<string, number> = {}
        for (const entry of entries) {
          const total = entry.video?.duration_seconds ?? 0
          if (total <= 0) continue
          const percent = Math.min(100, Math.max(0, (entry.progress_seconds / total) * 100))
          if (percent > 0.5) next[entry.video_id] = percent
        }
        setProgress(next)
      })
      .catch(() => {
        if (!cancelled) setProgress({})
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  return progress
}
