import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Check, Clock, Plus, X } from 'lucide-react'
import type { PlaylistSummary, VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'

interface PlaylistPickerProps {
  open: boolean
  video: VideoWithChannel
  onClose: () => void
  /** Called when Watch later state may have changed. */
  onWatchLaterChange?: (saved: boolean) => void
}

/** "Save to…" dialog: Watch later, custom playlists (toggle), and create new. */
export function PlaylistPicker({ open, video, onClose, onWatchLaterChange }: PlaylistPickerProps) {
  const { user } = useAuth()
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

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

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
    icon?: React.ReactNode
    onClick: () => void
    testId?: string
  }) => (
    <button
      type="button"
      data-testid={testId}
      disabled={busy}
      onClick={onClick}
      className="hover:bg-menu-hover flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left"
    >
      <span
        className={`flex size-5 shrink-0 items-center justify-center rounded ${
          checked ? 'bg-text text-bg' : 'border-border border'
        }`}
        aria-hidden="true"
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

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Save to playlist"
      data-testid="playlist-picker"
    >
      <button
        type="button"
        aria-label="Close playlist picker"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/60"
      />
      <div className="bg-menu shadow-menu border-divider animate-pop-in relative flex max-h-[80dvh] w-full max-w-sm flex-col rounded-xl border">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <h2 className="text-text text-base font-medium">Save video to…</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="text-text hover:bg-hover inline-flex size-8 items-center justify-center rounded-full"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2">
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
            <p className="text-text-secondary px-2 py-2 text-sm">
              No playlists yet. Create one below.
            </p>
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

        <form onSubmit={handleCreate} className="border-divider flex gap-2 border-t p-3">
          <input
            type="text"
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            maxLength={100}
            placeholder="New playlist name"
            aria-label="New playlist name"
            data-testid="picker-new-playlist-input"
            className="border-border bg-search text-text placeholder:text-text-secondary h-9 min-w-0 flex-1 rounded-lg border px-3 text-sm outline-none focus:border-link"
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
      </div>
    </div>
  )
}
