import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Check, Clock, Plus } from 'lucide-react'
import type { PlaylistSummary, VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { Dialog } from '@/components/ui/Dialog'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'

interface PlaylistPickerProps {
  open: boolean
  video: VideoWithChannel
  onClose: () => void
  /** Called when Watch later state may have changed. */
  onWatchLaterChange?: (saved: boolean) => void
}

/** "Save to playlist" dialog: checkbox list for Watch later, custom playlists and create new. */
export function PlaylistPicker({ open, video, onClose, onWatchLaterChange }: PlaylistPickerProps) {
  const { user } = useAuth()
  const location = useLocation()
  const { showToast } = useToast()
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([])
  const [watchLaterIds, setWatchLaterIds] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const [list, wl] = await Promise.all([repository.listPlaylists(user.id), repository.listWatchLater(user.id)])
      setPlaylists(list)
      setWatchLaterIds(wl.map((v) => v.id))
    } catch {
      showToast('Could not load your playlists')
    } finally {
      setLoading(false)
    }
  }, [user, showToast])

  useEffect(() => {
    if (!open) return
    setNewTitle('')
    void load()
  }, [open, load])

  const inWatchLater = watchLaterIds.includes(video.id)

  const toggleWatchLater = async () => {
    if (!user) return
    setBusy(true)
    try {
      const next = await repository.toggleWatchLater(user.id, video.id)
      setWatchLaterIds((ids) => (next ? [video.id, ...ids] : ids.filter((id) => id !== video.id)))
      onWatchLaterChange?.(next)
      showToast(next ? 'Saved to Watch later' : 'Removed from Watch later')
    } catch {
      showToast('Could not update Watch later')
    } finally {
      setBusy(false)
    }
  }

  const togglePlaylist = async (playlist: PlaylistSummary) => {
    setBusy(true)
    const contains = playlist.video_ids.includes(video.id)
    try {
      if (contains) await repository.removeFromPlaylist(playlist.id, video.id)
      else await repository.addToPlaylist(playlist.id, video.id)
      setPlaylists((list) =>
        list.map((p) =>
          p.id === playlist.id
            ? {
                ...p,
                video_ids: contains
                  ? p.video_ids.filter((id) => id !== video.id)
                  : [video.id, ...p.video_ids],
                item_count: contains ? Math.max(0, p.item_count - 1) : p.item_count + 1,
              }
            : p,
        ),
      )
      showToast(contains ? `Removed from ${playlist.title}` : `Saved to ${playlist.title}`)
    } catch {
      showToast('Could not update the playlist')
    } finally {
      setBusy(false)
    }
  }

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault()
    if (!user) return
    const title = newTitle.trim()
    if (!title) return
    setBusy(true)
    try {
      const created = await repository.createPlaylist(user.id, { title })
      await repository.addToPlaylist(created.id, video.id)
      setNewTitle('')
      await load()
      showToast(`Created “${created.title}” and saved the video`)
    } catch {
      showToast('Could not create the playlist')
    } finally {
      setBusy(false)
    }
  }

  const Row = ({
    checked,
    label,
    sub,
    icon,
    onClick,
    testId,
  }: {
    checked: boolean
    label: string
    sub?: string
    icon?: ReactNode
    onClick: () => void
    testId?: string
  }) => (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={checked}
      data-testid={testId}
      disabled={busy}
      onClick={onClick}
      className="hover:bg-menu-hover flex min-h-10 w-full items-center gap-3 rounded-lg px-2 py-2 text-left"
    >
      <span
        aria-hidden="true"
        className={`flex size-5 shrink-0 items-center justify-center rounded-[4px] ${
          checked ? 'bg-link text-bg' : 'border-border border'
        }`}
      >
        {checked && <Check size={14} strokeWidth={3} />}
      </span>
      {icon}
      <span className="min-w-0 flex-1">
        <span className="text-text block truncate text-sm">{label}</span>
        {sub && <span className="text-text-secondary block truncate text-xs">{sub}</span>}
      </span>
    </button>
  )

  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`)
    return (
      <Dialog
        open={open}
        onClose={onClose}
        title="Save video to..."
        testId="playlist-picker"
        maxWidthClass="max-w-[400px]"
        footer={
          <>
            <button
              type="button"
              onClick={onClose}
              data-testid="picker-cancel"
              className="text-text hover:bg-hover h-9 rounded-full px-4 text-sm font-medium"
            >
              Cancel
            </button>
            <Link
              to={`/signin?next=${next}`}
              data-testid="picker-sign-in"
              className="text-link hover:bg-link/10 inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
            >
              Sign in
            </Link>
          </>
        }
      >
        <p className="text-text-secondary px-1 py-2 text-sm leading-5">
          Sign in to save videos to a playlist.
        </p>
      </Dialog>
    )
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Save video to…"
      testId="playlist-picker"
      maxWidthClass="max-w-[400px]"
      bodyClassName="px-2 pb-2"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            data-testid="picker-cancel"
            className="text-text hover:bg-hover h-9 rounded-full px-4 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onClose}
            data-testid="picker-done"
            className="text-link hover:bg-link/10 h-9 rounded-full px-4 text-sm font-medium"
          >
            Done
          </button>
        </>
      }
    >
      <div className="px-2">
        <Row
          checked={inWatchLater}
          label="Watch later"
          sub="Private · saved for you"
          icon={<Clock size={20} aria-hidden="true" />}
          onClick={() => void toggleWatchLater()}
          testId="picker-watch-later"
        />
        <hr className="border-divider my-2" />
        {loading ? (
          <div className="space-y-2 p-2" aria-hidden="true">
            <div className="skeleton h-8 w-full rounded-lg" />
            <div className="skeleton h-8 w-full rounded-lg" />
          </div>
        ) : playlists.length === 0 ? (
          <p className="text-text-secondary px-2 py-2 text-sm">No playlists yet. Create one below.</p>
        ) : (
          playlists.map((playlist) => (
            <Row
              key={playlist.id}
              checked={playlist.video_ids.includes(video.id)}
              label={playlist.title}
              sub={`${playlist.item_count} ${playlist.item_count === 1 ? 'video' : 'videos'} · ${playlist.visibility}`}
              onClick={() => void togglePlaylist(playlist)}
              testId="picker-playlist-row"
            />
          ))
        )}
      </div>

      <form onSubmit={handleCreate} className="border-divider mt-2 flex gap-2 border-t px-2 pt-3">
        <input
          type="text"
          value={newTitle}
          onChange={(event) => setNewTitle(event.target.value)}
          maxLength={100}
          placeholder="New playlist name"
          aria-label="New playlist name"
          data-testid="picker-new-playlist-input"
          className="border-border bg-search text-text placeholder:text-text-secondary focus:border-link h-9 min-w-0 flex-1 rounded-lg border px-3 text-sm outline-none"
        />
        <button
          type="submit"
          disabled={!newTitle.trim() || busy}
          data-testid="picker-create-playlist"
          className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-medium disabled:opacity-50"
        >
          <Plus size={16} aria-hidden="true" />
          Create
        </button>
      </form>
    </Dialog>
  )
}
