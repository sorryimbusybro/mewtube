import { useCallback, useEffect, useState } from 'react'
import type { VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { appUrl } from '@/lib/url'
import { addToQueue, hideChannel, hideVideo } from './prefs'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'

/**
 * Shared actions for video cards and search result rows.
 * Saved state stays in the parent so the thumbnail quick action and the
 * three-dot menu always agree.
 */
export function useVideoActions(
  video: VideoWithChannel,
  onSavedChange?: (saved: boolean) => void,
  onHidden?: (videoId: string, channelId?: string) => void,
  initialSaved = false,
) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [saved, setSaved] = useState(initialSaved)

  useEffect(() => {
    setSaved(initialSaved)
  }, [initialSaved])

  const updateSaved = useCallback(
    (next: boolean) => {
      setSaved(next)
      onSavedChange?.(next)
    },
    [onSavedChange],
  )

  const toggleWatchLater = useCallback(async () => {
    if (!user) {
      showToast('Sign in to save videos to Watch later')
      return
    }
    try {
      const next = await repository.toggleWatchLater(user.id, video.id)
      updateSaved(next)
      showToast(next ? 'Saved to Watch later' : 'Removed from Watch later')
    } catch {
      showToast('Could not update Watch later')
    }
  }, [user, video.id, updateSaved, showToast])

  const addToQueueNow = useCallback(() => {
    const added = addToQueue(video.id)
    showToast(added ? 'Added to queue' : 'Already in your queue')
  }, [video.id, showToast])

  const share = useCallback(async () => {
    const url = appUrl(`/watch?v=${encodeURIComponent(video.id)}`)
    try {
      await navigator.clipboard.writeText(url)
      showToast('Link copied to clipboard')
    } catch {
      showToast('Copy the link from the address bar')
    }
  }, [video.id, showToast])

  const notInterested = useCallback(() => {
    hideVideo(video.id)
    onHidden?.(video.id)
    showToast('Video hidden. It will not show in your feeds.')
  }, [video.id, onHidden, showToast])

  const dontRecommendChannel = useCallback(() => {
    hideChannel(video.channel_id)
    hideVideo(video.id)
    onHidden?.(video.id, video.channel_id)
    showToast("We'll recommend fewer videos from this channel.")
  }, [video.id, video.channel_id, onHidden, showToast])

  const report = useCallback(() => {
    showToast('Report sent. Thanks for letting us know.')
  }, [showToast])

  return {
    saved,
    updateSaved,
    toggleWatchLater,
    addToQueue: addToQueueNow,
    share,
    notInterested,
    dontRecommendChannel,
    report,
  }
}
