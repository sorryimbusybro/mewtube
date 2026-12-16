import { useCallback, useRef, useState, type MouseEvent } from 'react'
import { Clock, EyeOff, Flag, ListPlus, MoreVertical, Share2, Trash2 } from 'lucide-react'
import type { VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { addToQueue, hideVideo } from '@/features/videos/prefs'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { useClickOutside } from '@/hooks/useClickOutside'

interface VideoMenuProps {
  video: VideoWithChannel
  /** Optional: true when the video is already in Watch later. */
  saved?: boolean
  onSavedChange?: (saved: boolean) => void
  /** Called after "Not interested" hides the video. */
  onHidden?: (videoId: string) => void
  /** Extra class for the trigger button. */
  triggerClassName?: string
  /** Mark the trigger visible at all times (used in dense rows). */
  alwaysVisible?: boolean
}

/**
 * Card overflow menu: Save to Watch later, Add to queue, Share,
 * Not interested, Report. Works signed out (shows a friendly toast).
 */
export function VideoMenu({
  video,
  saved: savedProp,
  onSavedChange,
  onHidden,
  triggerClassName = '',
  alwaysVisible = false,
}: VideoMenuProps) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState<boolean | undefined>(savedProp)
  const close = useCallback(() => setOpen(false), [])
  const rootRef = useRef<HTMLDivElement>(null)
  useClickOutside(rootRef, close, open)

  const stop = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
  }

  const handleSave = async () => {
    close()
    if (!user) {
      showToast('Sign in to save videos to Watch later')
      return
    }
    try {
      const next = await repository.toggleWatchLater(user.id, video.id)
      setSaved(next)
      onSavedChange?.(next)
      showToast(next ? 'Saved to Watch later' : 'Removed from Watch later')
    } catch {
      showToast('Could not update Watch later')
    }
  }

  const handleQueue = () => {
    close()
    const added = addToQueue(video.id)
    showToast(added ? 'Added to queue' : 'Already in your queue')
  }

  const handleShare = async () => {
    close()
    const url = `${window.location.origin}/watch?v=${encodeURIComponent(video.id)}`
    try {
      await navigator.clipboard.writeText(url)
      showToast('Link copied to clipboard')
    } catch {
      showToast('Copy the link from the address bar')
    }
  }

  const handleHide = () => {
    close()
    hideVideo(video.id)
    onHidden?.(video.id)
    showToast('Video hidden. It will not show in your feeds.')
  }

  const handleReport = () => {
    close()
    showToast('Report sent. Thanks for letting us know.')
  }

  const isSaved = saved ?? savedProp ?? false

  return (
    <div ref={rootRef} className={`relative ${triggerClassName}`} onClick={stop}>
      <button
        type="button"
        aria-label={`More actions for ${video.title}`}
        title="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid="video-menu-button"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setOpen((value) => !value)
        }}
        className={`text-text hover:bg-hover active:bg-active inline-flex size-8 items-center justify-center rounded-full transition-opacity duration-150 focus-visible:opacity-100 ${
          alwaysVisible ? '' : 'lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100'
        }`}
      >
        <MoreVertical size={20} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          data-testid="video-menu"
          className="bg-menu shadow-menu animate-pop-in border-divider absolute top-9 right-0 z-[60] w-60 max-w-[calc(100vw-16px)] rounded-xl border py-1.5"
        >
          <button
            type="button"
            role="menuitem"
            data-testid="menu-save-watch-later"
            onClick={() => void handleSave()}
            className="text-text hover:bg-menu-hover flex h-10 w-full items-center gap-4 px-4 text-left text-sm"
          >
            {isSaved ? (
              <Trash2 size={18} aria-hidden="true" />
            ) : (
              <Clock size={18} aria-hidden="true" />
            )}
            {isSaved ? 'Remove from Watch later' : 'Save to Watch later'}
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="menu-add-queue"
            onClick={handleQueue}
            className="text-text hover:bg-menu-hover flex h-10 w-full items-center gap-4 px-4 text-left text-sm"
          >
            <ListPlus size={18} aria-hidden="true" />
            Add to queue
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="menu-share"
            onClick={() => void handleShare()}
            className="text-text hover:bg-menu-hover flex h-10 w-full items-center gap-4 px-4 text-left text-sm"
          >
            <Share2 size={18} aria-hidden="true" />
            Share
          </button>
          <hr className="border-divider my-1" />
          <button
            type="button"
            role="menuitem"
            data-testid="menu-not-interested"
            onClick={handleHide}
            className="text-text hover:bg-menu-hover flex h-10 w-full items-center gap-4 px-4 text-left text-sm"
          >
            <EyeOff size={18} aria-hidden="true" />
            Not interested
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="menu-report"
            onClick={handleReport}
            className="text-text hover:bg-menu-hover flex h-10 w-full items-center gap-4 px-4 text-left text-sm"
          >
            <Flag size={18} aria-hidden="true" />
            Report
          </button>
        </div>
      )}
    </div>
  )
}
