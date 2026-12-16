import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ListVideo, Play, Trash2, X } from 'lucide-react'
import type { PlaylistWithVideos } from '@/types'
import { repository } from '@/lib/data'
import { formatDuration, formatViews, timeAgo } from '@/lib/format'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'

/** /playlist?list=ID (or /playlist/:playlistId) — Watch later, Liked videos and custom playlists. */
export function PlaylistDetailPage() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const playlistId = params.playlistId ?? searchParams.get('list') ?? ''
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showToast } = useToast()
  const [playlist, setPlaylist] = useState<PlaylistWithVideos | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const isSystem = playlistId === 'WL' || playlistId === 'LL'

  useEffect(() => {
    let cancelled = false
    if (!playlistId) {
      setPlaylist(null)
      setLoading(false)
      return
    }
    if (isSystem && !user) {
      setPlaylist(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(false)
    repository
      .getPlaylist(playlistId)
      .then((found) => {
        if (cancelled) return
        setPlaylist(found)
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setError(true)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [playlistId, isSystem, user, reloadKey])

  const removeItem = async (videoId: string) => {
    if (!playlist) return
    const previous = playlist
    setPlaylist({ ...playlist, videos: playlist.videos.filter((v) => v.id !== videoId) })
    try {
      await repository.removeFromPlaylist(playlist.id, videoId)
      showToast('Removed from playlist')
    } catch {
      setPlaylist(previous)
      showToast('Could not remove the video')
    }
  }

  const deletePlaylist = async () => {
    if (!playlist || isSystem) return
    try {
      await repository.deletePlaylist(playlist.id)
      showToast('Playlist deleted')
      navigate('/playlists')
    } catch {
      showToast('Could not delete the playlist')
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl animate-pulse px-4 py-6" aria-busy="true">
        <div className="skeleton h-8 w-56 rounded" />
        <div className="skeleton mt-4 h-5 w-40 rounded" />
        <div className="mt-6 space-y-3">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="skeleton h-24 rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<ListVideo size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Something went wrong"
          description="Could not load this playlist."
          action={
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="bg-chip hover:bg-chip-hover text-text h-9 rounded-full px-4 text-sm font-medium"
            >
              Try again
            </button>
          }
        />
      </div>
    )
  }

  if (!playlist) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<ListVideo size={40} strokeWidth={1.5} aria-hidden="true" />}
          title={isSystem && !user ? 'Sign in to see this playlist' : 'This playlist is not available'}
          description={
            isSystem && !user
              ? 'Your Watch later and Liked videos are private to your account.'
              : 'It may have been deleted, or the link is wrong.'
          }
          action={
            <Link
              to="/playlists"
              className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
            >
              Back to playlists
            </Link>
          }
        />
      </div>
    )
  }

  const canEdit = !isSystem && user?.id === playlist.user_id

  return (
    <div data-testid="playlist-page" className="mx-auto w-full max-w-4xl px-3 py-4 pb-12 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="bg-chip flex aspect-video w-full max-w-[200px] shrink-0 items-center justify-center overflow-hidden rounded-xl">
          {playlist.videos[0] ? (
            <img src={playlist.videos[0].thumbnail_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <ListVideo size={40} className="text-text-secondary" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-text text-2xl font-bold">{playlist.title}</h1>
          <p className="text-text-secondary mt-1 text-sm">
            {playlist.videos.length} {playlist.videos.length === 1 ? 'video' : 'videos'} ·{' '}
            <span className="capitalize">{isSystem ? 'Private' : playlist.visibility}</span>
          </p>
          {playlist.description && <p className="text-text-secondary mt-1 text-sm">{playlist.description}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {playlist.videos[0] && (
              <Link
                to={`/watch?v=${encodeURIComponent(playlist.videos[0].id)}`}
                data-testid="playlist-play-all"
                className="bg-text text-bg inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium hover:opacity-90"
              >
                <Play size={18} aria-hidden="true" />
                Play all
              </Link>
            )}
            {canEdit && (
              <>
                <Link
                  to="/playlists"
                  className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
                >
                  Edit in Playlists
                </Link>
                <button
                  type="button"
                  onClick={() => void deletePlaylist()}
                  data-testid="playlist-page-delete"
                  className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium"
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col divide-y divide-divider">
        {playlist.videos.length === 0 ? (
          <EmptyState
            icon={<ListVideo size={40} strokeWidth={1.5} aria-hidden="true" />}
            title="This playlist is empty"
            description="Use Save on any video to add it to a playlist."
            action={
              <Link
                to="/"
                className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
              >
                Browse videos
              </Link>
            }
          />
        ) : (
          playlist.videos.map((video, index) => (
            <div key={video.id} data-testid="playlist-item" className="flex items-start gap-3 py-3">
              <span className="text-text-secondary w-5 shrink-0 pt-6 text-center text-xs tabular-nums">
                {index + 1}
              </span>
              <Link
                to={`/watch?v=${encodeURIComponent(video.id)}`}
                className="bg-chip relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg sm:w-40"
              >
                <img src={video.thumbnail_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 text-[10px] leading-4 text-white tabular-nums">
                  {formatDuration(video.duration_seconds)}
                </span>
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/watch?v=${encodeURIComponent(video.id)}`}
                  className="text-text line-clamp-2 text-sm leading-5 font-medium sm:text-base"
                >
                  {video.title}
                </Link>
                <p className="text-text-secondary mt-1 text-xs sm:text-sm">{video.channel.name}</p>
                <p className="text-text-secondary text-xs sm:text-sm">
                  {formatViews(video.views_count)} · {timeAgo(video.published_at)}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${video.title} from playlist`}
                data-testid="playlist-remove"
                onClick={() => void removeItem(video.id)}
                className="text-text hover:bg-hover inline-flex size-8 shrink-0 items-center justify-center rounded-full"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
