import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Clock, ListVideo, Pencil, Plus, ThumbsUp, Trash2 } from 'lucide-react'
import type { PlaylistSummary, VideoVisibility } from '@/types'
import { repository } from '@/lib/data'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'

interface PlaylistDialogProps {
  mode: 'create' | 'rename'
  initialTitle?: string
  initialVisibility?: VideoVisibility
  onClose: () => void
  onSubmit: (title: string, visibility: VideoVisibility) => Promise<void>
}

function PlaylistDialog({ mode, initialTitle = '', initialVisibility = 'private', onClose, onSubmit }: PlaylistDialogProps) {
  const [title, setTitle] = useState(initialTitle)
  const [visibility, setVisibility] = useState<VideoVisibility>(initialVisibility)
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    try {
      await onSubmit(title.trim(), visibility)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-black/60" />
      <form
        onSubmit={(event) => void submit(event)}
        data-testid="playlist-dialog"
        className="bg-menu shadow-menu border-divider animate-pop-in relative w-full max-w-sm rounded-xl border p-4"
      >
        <h2 className="text-text text-base font-medium">
          {mode === 'create' ? 'New playlist' : 'Edit playlist'}
        </h2>
        <label className="mt-3 flex flex-col gap-1 text-xs text-text-secondary">
          Title
          <input
            autoFocus
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={100}
            required
            data-testid="playlist-title-input"
            className="text-text border-border bg-search placeholder:text-text-secondary focus:border-link h-10 w-full rounded-lg border px-3 text-sm outline-none"
          />
        </label>
        <label className="mt-3 flex flex-col gap-1 text-xs text-text-secondary">
          Visibility
          <select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as VideoVisibility)}
            data-testid="playlist-visibility-select"
            className="text-text border-border bg-search focus:border-link h-10 w-full rounded-lg border px-3 text-sm outline-none"
          >
            <option value="private">Private</option>
            <option value="unlisted">Unlisted</option>
            <option value="public">Public</option>
          </select>
        </label>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="text-text hover:bg-hover h-9 rounded-full px-4 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !title.trim()}
            data-testid="playlist-dialog-submit"
            className="bg-link h-9 rounded-full px-4 text-sm font-medium text-white disabled:opacity-50"
          >
            {busy ? 'Saving…' : mode === 'create' ? 'Create' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}

/** /playlists — custom playlists with create, rename and delete. */
export function PlaylistsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [dialog, setDialog] = useState<'create' | PlaylistSummary | null>(null)
  const [deleting, setDeleting] = useState<PlaylistSummary | null>(null)
  const [watchLaterCount, setWatchLaterCount] = useState<number | null>(null)
  const [likedCount, setLikedCount] = useState<number | null>(null)

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [list, wl, liked] = await Promise.all([
        repository.listPlaylists(user.id),
        repository.listWatchLater(user.id),
        repository.listLikedVideos(user.id),
      ])
      setPlaylists(list)
      setWatchLaterCount(wl.length)
      setLikedCount(liked.length)
    } catch {
      showToast('Could not load your playlists')
    } finally {
      setLoading(false)
    }
  }, [user, showToast])

  useEffect(() => {
    void load()
  }, [load])

  const create = async (title: string, visibility: VideoVisibility) => {
    if (!user) return
    await repository.createPlaylist(user.id, { title, visibility })
    showToast('Playlist created')
    await load()
  }

  const rename = async (playlist: PlaylistSummary, title: string, visibility: VideoVisibility) => {
    await repository.updatePlaylist(playlist.id, { title, visibility })
    showToast('Playlist updated')
    await load()
  }

  const remove = async (playlist: PlaylistSummary) => {
    try {
      await repository.deletePlaylist(playlist.id)
      setDeleting(null)
      showToast('Playlist deleted')
      await load()
    } catch {
      showToast('Could not delete the playlist')
    }
  }

  if (!user) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<ListVideo size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Sign in to see your playlists"
          description="Create playlists and save videos for later."
        />
      </div>
    )
  }

  return (
    <div data-testid="playlists-page" className="mx-auto w-full max-w-5xl px-3 py-4 pb-12 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-text text-2xl font-bold">Playlists</h1>
        <button
          type="button"
          onClick={() => setDialog('create')}
          data-testid="playlists-new-button"
          className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium"
        >
          <Plus size={18} aria-hidden="true" />
          New playlist
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          to="/playlist?list=WL"
          data-testid="system-playlist-watch-later"
          className="border-border hover:bg-hover flex items-center gap-3 rounded-xl border p-3"
        >
          <span className="bg-chip flex size-12 shrink-0 items-center justify-center rounded-lg">
            <Clock size={22} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="text-text block truncate text-sm font-medium">Watch later</span>
            <span className="text-text-secondary block text-xs">
              {watchLaterCount === null ? '…' : `${watchLaterCount} ${watchLaterCount === 1 ? 'video' : 'videos'}`} · Private
            </span>
          </span>
        </Link>
        <Link
          to="/playlist?list=LL"
          data-testid="system-playlist-liked"
          className="border-border hover:bg-hover flex items-center gap-3 rounded-xl border p-3"
        >
          <span className="bg-chip flex size-12 shrink-0 items-center justify-center rounded-lg">
            <ThumbsUp size={22} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="text-text block truncate text-sm font-medium">Liked videos</span>
            <span className="text-text-secondary block text-xs">
              {likedCount === null ? '…' : `${likedCount} ${likedCount === 1 ? 'video' : 'videos'}`} · Private
            </span>
          </span>
        </Link>
      </div>

      <h2 className="text-text mt-8 mb-3 text-lg font-bold">Your playlists</h2>
      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
          <div className="skeleton h-20 rounded-xl" />
          <div className="skeleton h-20 rounded-xl" />
        </div>
      ) : playlists.length === 0 ? (
        <EmptyState
          icon={<ListVideo size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="No custom playlists yet"
          description="Create a playlist, then use Save on any video to add it."
          action={
            <button
              type="button"
              onClick={() => setDialog('create')}
              className="bg-chip hover:bg-chip-hover text-text h-9 rounded-full px-4 text-sm font-medium"
            >
              New playlist
            </button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {playlists.map((playlist) => (
            <div
              key={playlist.id}
              data-testid="playlist-card"
              className="border-border hover:bg-hover flex items-center gap-3 rounded-xl border p-3"
            >
              <Link
                to={`/playlist?list=${encodeURIComponent(playlist.id)}`}
                className="min-w-0 flex-1"
              >
                <span className="text-text block truncate text-sm font-medium">{playlist.title}</span>
                <span className="text-text-secondary block text-xs capitalize">
                  {playlist.item_count} {playlist.item_count === 1 ? 'video' : 'videos'} · {playlist.visibility}
                </span>
              </Link>
              <button
                type="button"
                aria-label={`Edit ${playlist.title}`}
                data-testid="playlist-rename-button"
                onClick={() => setDialog(playlist)}
                className="text-text hover:bg-hover inline-flex size-8 shrink-0 items-center justify-center rounded-full"
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Delete ${playlist.title}`}
                data-testid="playlist-delete-button"
                onClick={() => setDeleting(playlist)}
                className="text-text hover:bg-hover inline-flex size-8 shrink-0 items-center justify-center rounded-full"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {dialog === 'create' && (
        <PlaylistDialog mode="create" onClose={() => setDialog(null)} onSubmit={create} />
      )}
      {dialog && dialog !== 'create' && (
        <PlaylistDialog
          mode="rename"
          initialTitle={dialog.title}
          initialVisibility={(dialog.visibility as VideoVisibility) ?? 'private'}
          onClose={() => setDialog(null)}
          onSubmit={(title, visibility) => rename(dialog, title, visibility)}
        />
      )}

      {deleting && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Cancel"
            onClick={() => setDeleting(null)}
            className="absolute inset-0 cursor-default bg-black/60"
          />
          <div className="bg-menu shadow-menu border-divider animate-pop-in relative w-full max-w-sm rounded-xl border p-4">
            <h2 className="text-text text-base font-medium">Delete “{deleting.title}”?</h2>
            <p className="text-text-secondary mt-1 text-sm">This removes the playlist. The videos stay on Mewtube.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="text-text hover:bg-hover h-9 rounded-full px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="playlist-delete-confirm"
                onClick={() => void remove(deleting)}
                className="bg-accent h-9 rounded-full px-4 text-sm font-medium text-white hover:bg-accent-hover"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
