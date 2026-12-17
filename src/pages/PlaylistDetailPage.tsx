import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ListVideo, MoreVertical, Play, Shuffle, Share2, ThumbsUp, Trash2, X } from 'lucide-react'
import { useClickOutside } from '@/hooks/useClickOutside'
import type { PlaylistWithVideos, VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { appUrl } from '@/lib/url'
import { formatDuration, formatViews, timeAgo } from '@/lib/format'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { ShareDialog } from '@/features/share/ShareDialog'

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
  const [shareOpen, setShareOpen] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)
  const [menuVideoId, setMenuVideoId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useClickOutside(menuRef, () => setMenuVideoId(null), menuVideoId !== null)

  const isSystem = playlistId === 'WL' || playlistId === 'LL'
  const isLiked = playlistId === 'LL'
  const isWatchLater = playlistId === 'WL'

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

  const removeItem = async (video: VideoWithChannel) => {
    if (!playlist) return
    setRemoving(video.id)
    const previous = playlist
    setPlaylist({ ...playlist, videos: playlist.videos.filter((v) => v.id !== video.id) })
    try {
      if (isLiked && user) {
        await repository.setVideoReaction(user.id, video.id, null)
      } else {
        await repository.removeFromPlaylist(playlist.id, video.id)
      }
      showToast(isLiked ? 'Removed from Liked videos' : 'Removed from playlist')
    } catch {
      setPlaylist(previous)
      showToast('Could not remove the video')
    } finally {
      setRemoving(null)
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

  const playAll = () => {
    if (playlist?.videos[0]) {
      navigate(`/watch?v=${encodeURIComponent(playlist.videos[0].id)}`)
    }
  }

  const shuffle = () => {
    if (!playlist || playlist.videos.length === 0) return
    const pick = playlist.videos[Math.floor(Math.random() * playlist.videos.length)]
    navigate(`/watch?v=${encodeURIComponent(pick.id)}`)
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
  const collage = playlist.videos.slice(0, 4)

  return (
    <div data-testid="playlist-page" className="mx-auto w-full max-w-4xl px-3 py-4 pb-12 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        {isLiked ? (
          collage.length === 0 ? (
            <div className="bg-chip flex aspect-video w-full max-w-[220px] shrink-0 items-center justify-center overflow-hidden rounded-xl">
              <ThumbsUp size={40} className="text-text-secondary" aria-hidden="true" />
            </div>
          ) : collage.length === 1 ? (
            <div className="bg-chip relative aspect-video w-full max-w-[220px] shrink-0 overflow-hidden rounded-xl">
              <img
                src={collage[0].thumbnail_url}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="bg-chip grid aspect-video w-full max-w-[220px] shrink-0 grid-cols-2 gap-1 overflow-hidden rounded-xl p-1">
              {collage.map((video) => (
                <img
                  key={video.id}
                  src={video.thumbnail_url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="aspect-video h-full w-full rounded-lg object-cover"
                />
              ))}
              {collage.length === 3
                ? Array.from({ length: 1 }).map((_, index) => (
                    <span
                      key={`empty-${index}`}
                      aria-hidden="true"
                      className="bg-elevated aspect-video rounded-lg"
                    />
                  ))
                : null}
            </div>
          )
        ) : (
          <div className="bg-chip flex aspect-video w-full max-w-[220px] shrink-0 items-center justify-center overflow-hidden rounded-xl">
            {playlist.videos[0] ? (
              <img src={playlist.videos[0].thumbnail_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <ListVideo size={40} className="text-text-secondary" aria-hidden="true" />
            )}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h1 className="text-text text-2xl font-bold sm:text-3xl">{playlist.title}</h1>
          <p className="text-text-secondary mt-1 text-sm">
            {isLiked ? 'Mewtube' : isWatchLater ? 'Private' : playlist.visibility} •{' '}
            {playlist.videos.length} {playlist.videos.length === 1 ? 'video' : 'videos'}
          </p>
          {playlist.description && <p className="text-text-secondary mt-1 text-sm">{playlist.description}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {playlist.videos[0] && (
              <button
                type="button"
                onClick={playAll}
                data-testid="playlist-play-all"
                className="bg-text text-bg inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium hover:opacity-90"
              >
                <Play size={18} aria-hidden="true" />
                Play all
              </button>
            )}
            {playlist.videos.length > 1 && (
              <button
                type="button"
                onClick={shuffle}
                data-testid="playlist-shuffle"
                className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium"
              >
                <Shuffle size={18} aria-hidden="true" />
                Shuffle
              </button>
            )}
            {playlist.videos.length > 0 && (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                data-testid="playlist-share"
                aria-label="Share playlist"
                className="text-text hover:bg-hover inline-flex size-9 items-center justify-center rounded-full"
              >
                <Share2 size={18} aria-hidden="true" />
              </button>
            )}
            {canEdit && (
              <>
                <Link
                  to="/playlists"
                  className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
                >
                  Edit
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
            description={
              isLiked
                ? 'Videos you like will show up here.'
                : 'Use Save on any video to add it to a playlist.'
            }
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
            <div
              key={video.id}
              data-testid="playlist-item"
              className="group flex items-start gap-3 py-3"
            >
              <span className="text-text-secondary w-6 shrink-0 pt-5 text-center text-sm tabular-nums">
                {index + 1}
              </span>
              <Link
                to={`/watch?v=${encodeURIComponent(video.id)}`}
                className="bg-chip relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg sm:w-40"
              >
                <img src={video.thumbnail_url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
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
                <Link
                  to={`/channel/${encodeURIComponent(video.channel_id)}`}
                  className="text-text-secondary hover:text-text mt-1 block text-xs sm:text-sm"
                >
                  {video.channel.name}
                </Link>
                <p className="text-text-secondary text-xs sm:text-sm">
                  {formatViews(video.views_count)} • {timeAgo(video.published_at)}
                </p>
              </div>
              <div
                ref={menuVideoId === video.id ? menuRef : null}
                className="relative shrink-0"
              >
                <button
                  type="button"
                  aria-label={`More actions for ${video.title}`}
                  data-testid="playlist-menu-button"
                  onClick={() =>
                    setMenuVideoId((current) => (current === video.id ? null : video.id))
                  }
                  className="text-text hover:bg-hover inline-flex size-8 items-center justify-center rounded-full"
                >
                  <MoreVertical size={18} aria-hidden="true" />
                </button>
                {menuVideoId === video.id && (
                  <div
                    role="menu"
                    data-testid="playlist-menu"
                    className="bg-menu shadow-menu animate-pop-in absolute top-9 right-0 z-[60] w-56 rounded-xl py-1.5"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="playlist-remove"
                      disabled={removing === video.id}
                      onClick={() => void removeItem(video)}
                      className="text-text hover:bg-menu-hover flex h-9 w-full items-center gap-3 px-4 text-left text-sm disabled:opacity-50"
                    >
                      <X size={18} aria-hidden="true" />
                      {isLiked ? 'Remove from Liked videos' : 'Remove from playlist'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {shareOpen && playlist.videos[0] && (
        <ShareDialog
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          url={appUrl(`/playlist?list=${encodeURIComponent(playlistId)}`)}
        />
      )}
    </div>
  )
}