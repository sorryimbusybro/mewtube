import { useCallback, useRef, useState, type MouseEvent } from 'react'
import {
  Ban,
  Clock,
  EyeOff,
  Flag,
  ListVideo,
  MoreVertical,
  Share2,
  Trash2,
} from 'lucide-react'
import type { VideoWithChannel } from '@/types'
import { useVideoActions } from '@/features/videos/useVideoActions'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { useClickOutside } from '@/hooks/useClickOutside'
import { PlaylistPicker } from '@/features/playlists/PlaylistPicker'

interface VideoMenuProps {
  video: VideoWithChannel
  /** Optional: true when the video is already in Watch later. */
  saved?: boolean
  onSavedChange?: (saved: boolean) => void
  /** Called after "Not interested" or "Don't recommend channel" hides the video. */
  onHidden?: (videoId: string, channelId?: string) => void
  /** Extra class for the trigger button. */
  triggerClassName?: string
  /** Mark the trigger visible at all times (used in dense rows). */
  alwaysVisible?: boolean
}

const rowClass =
  'text-text hover:bg-menu-hover flex h-10 w-full items-center gap-4 px-4 text-left text-sm'

/**
 * YouTube-style overflow menu: Save to Watch later, Save to playlist, Share,
 * Not interested, Don't recommend channel, Report. 40px rows, dark #282828
 * panel with shadow. Closes on outside click, Escape and after an action.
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
  const actions = useVideoActions(video, onSavedChange, onHidden, savedProp ?? false)
  const [open, setOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const rootRef = useRef<HTMLDivElement>(null)
  useClickOutside(rootRef, close, open || pickerOpen)

  const stop = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
  }

  const isSaved = savedProp ?? actions.saved

  const openPicker = () => {
    close()
    if (!user) {
      showToast('Sign in to save videos to playlists')
      return
    }
    setPickerOpen(true)
  }

  return (
    <>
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
        className={`text-text hover:bg-hover active:bg-active inline-flex size-9 items-center justify-center rounded-full transition-opacity duration-150 focus-visible:opacity-100 ${
          alwaysVisible ? '' : 'lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100'
        }`}
      >
        <MoreVertical size={20} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          data-testid="video-menu"
          className="bg-menu shadow-menu animate-pop-in absolute top-10 right-0 z-[60] w-64 max-w-[calc(100vw-16px)] rounded-xl py-1.5"
        >
          <button
            type="button"
            role="menuitem"
            data-testid="menu-save-watch-later"
            onClick={() => {
              close()
              void actions.toggleWatchLater()
            }}
            className={rowClass}
          >
            {isSaved ? (
              <Trash2 size={20} aria-hidden="true" className="shrink-0" />
            ) : (
              <Clock size={20} aria-hidden="true" className="shrink-0" />
            )}
            {isSaved ? 'Remove from Watch later' : 'Save to Watch later'}
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="menu-save-playlist"
            onClick={openPicker}
            className={rowClass}
          >
            <ListVideo size={20} aria-hidden="true" className="shrink-0" />
            Save to playlist
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="menu-share"
            onClick={() => {
              close()
              void actions.share()
            }}
            className={rowClass}
          >
            <Share2 size={20} aria-hidden="true" className="shrink-0" />
            Share
          </button>
          <hr className="border-divider my-1.5" />
          <button
            type="button"
            role="menuitem"
            data-testid="menu-not-interested"
            onClick={() => {
              close()
              actions.notInterested()
            }}
            className={rowClass}
          >
            <EyeOff size={20} aria-hidden="true" className="shrink-0" />
            Not interested
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="menu-dont-recommend"
            onClick={() => {
              close()
              actions.dontRecommendChannel()
            }}
            className={rowClass}
          >
            <Ban size={20} aria-hidden="true" className="shrink-0" />
            Don&apos;t recommend channel
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="menu-report"
            onClick={() => {
              close()
              actions.report()
            }}
            className={rowClass}
          >
            <Flag size={20} aria-hidden="true" className="shrink-0" />
            Report
          </button>
        </div>
      )}

      </div>

      {pickerOpen && (
        <PlaylistPicker
          open={pickerOpen}
          video={video}
          onClose={() => setPickerOpen(false)}
          onWatchLaterChange={(next) => actions.updateSaved(next)}
        />
      )}
    </>
  )
}
