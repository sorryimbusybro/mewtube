import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Bell,
  Bookmark,
  Download,
  Flag,
  ListVideo,
  MoreVertical,
  Share2,
  ThumbsDown,
  ThumbsUp,
  VideoOff,
} from 'lucide-react'
import type { ReactionValue, VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { readStore, writeStore } from '@/lib/data/localStore'
import { appUrl } from '@/lib/url'
import { formatCompactNumber, formatSubscriberCount } from '@/lib/format'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { VideoPlayer } from '@/components/video/VideoPlayer'
import { DescriptionBox } from '@/components/video/DescriptionBox'
import { UpNextList, type RecommendationFilter } from '@/components/video/UpNextList'
import { CommentsSection } from '@/features/comments/CommentsSection'
import { PlaylistPicker } from '@/features/playlists/PlaylistPicker'
import { ShareDialog } from '@/features/share/ShareDialog'
import { DownloadDialog } from '@/features/videos/DownloadDialog'
import { QueuePanel } from '@/features/queue/QueuePanel'
import { clearQueue, getQueue, removeFromQueue } from '@/features/videos/prefs'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { useClickOutside } from '@/hooks/useClickOutside'

const CATEGORY_LABELS: Record<string, string> = {
  all: 'All',
  music: 'Music',
  gaming: 'Gaming',
  live: 'Live',
  news: 'News',
  sports: 'Sports',
  learning: 'Learning',
  comedy: 'Comedy',
  podcasts: 'Podcasts',
  cooking: 'Cooking',
  travel: 'Travel',
  tech: 'Technology',
  fashion: 'Fashion',
  science: 'Science',
}

interface ActionPillProps {
  label: string
  icon: ReactNode
  onClick: () => void
  testId?: string
  pressed?: boolean
}

function ActionPill({ label, icon, onClick, testId, pressed }: ActionPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      aria-pressed={pressed}
      className="bg-chip hover:bg-chip-hover text-text flex h-9 shrink-0 items-center gap-1 rounded-full px-2.5 text-sm font-medium transition-colors"
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

function WatchSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1750px] animate-pulse xl:px-4 xl:pt-5 2xl:px-6" aria-busy="true" aria-label="Loading video">
      <div className="flex flex-col xl:flex-row xl:gap-6">
        <div className="min-w-0 flex-1">
          <div className="skeleton aspect-video w-full bg-black xl:rounded-xl" />
          <div className="space-y-3 px-3 pt-4 sm:px-0">
            <div className="skeleton h-6 w-4/5 rounded" />
            <div className="flex items-center gap-3">
              <div className="skeleton size-10 rounded-full" />
              <div className="skeleton h-5 w-40 rounded" />
              <div className="skeleton ml-auto h-9 w-28 rounded-full" />
            </div>
            <div className="skeleton h-20 w-full rounded-xl" />
          </div>
        </div>
        <div className="mt-6 w-full space-y-3 px-3 sm:px-0 xl:mt-0 xl:w-[390px] xl:shrink-0">
          <div className="flex gap-2">
            <div className="skeleton h-8 w-16 rounded-lg" />
            <div className="skeleton h-8 w-28 rounded-lg" />
            <div className="skeleton h-8 w-20 rounded-lg" />
          </div>
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex gap-2">
              <div className="skeleton aspect-video w-[168px] shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2 py-1">
                <div className="skeleton h-3.5 w-full rounded" />
                <div className="skeleton h-3.5 w-2/3 rounded" />
                <div className="skeleton h-3 w-1/2 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Watch page: custom player, video info + actions, description, comments, Up next. */
export function WatchPage() {
  const [searchParams] = useSearchParams()
  const videoId = searchParams.get('v') ?? ''
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showToast } = useToast()

  const [video, setVideo] = useState<VideoWithChannel | null>(null)
  const [recommended, setRecommended] = useState<VideoWithChannel[]>([])
  const [loading, setLoading] = useState(true)
  const [recLoading, setRecLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [theater, setTheater] = useState(false)
  const [autoplay, setAutoplay] = useState<boolean>(() => readStore('ui:autoplay', true))
  const [reaction, setReaction] = useState<ReactionValue | null>(null)
  const [subscribed, setSubscribed] = useState(false)
  const [saved, setSaved] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [downloadOpen, setDownloadOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [recFilter, setRecFilter] = useState<RecommendationFilter>('all')
  const [queueVideos, setQueueVideos] = useState<VideoWithChannel[]>([])
  const moreRef = useRef<HTMLDivElement>(null)
  const closeMore = useCallback(() => setMoreOpen(false), [])
  useClickOutside(moreRef, closeMore, moreOpen)

  const refreshQueue = useCallback(async () => {
    const ids = getQueue()
    if (ids.length === 0) {
      setQueueVideos([])
      return
    }
    try {
      setQueueVideos(await repository.getVideosByIds(ids))
    } catch {
      setQueueVideos([])
    }
  }, [])

  useEffect(() => {
    void refreshQueue()
    const onChange = () => void refreshQueue()
    window.addEventListener('mewtube:queue-changed', onChange)
    return () => window.removeEventListener('mewtube:queue-changed', onChange)
  }, [refreshQueue])

  // Load the video + recommendations whenever `?v=` changes.
  useEffect(() => {
    let cancelled = false
    if (!videoId) {
      setNotFound(true)
      setLoading(false)
      setRecLoading(false)
      return
    }
    setLoading(true)
    setNotFound(false)
    setVideo(null)
    setRecommended([])
    setRecLoading(true)
    setReaction(null)
    setSubscribed(false)
    setSaved(false)
    setPickerOpen(false)
    setShareOpen(false)
    setDownloadOpen(false)
    setMoreOpen(false)
    setRecFilter('all')

    repository
      .getVideo(videoId)
      .then((found) => {
        if (cancelled) return
        if (!found) {
          setNotFound(true)
          setLoading(false)
          setRecLoading(false)
          return
        }
        setVideo(found)
        setLoading(false)
        repository
          .getRecommendedVideos(found.id, 16)
          .then((list) => {
            if (cancelled) return
            setRecommended(list.filter((item) => !item.is_short))
            setRecLoading(false)
          })
          .catch(() => {
            if (!cancelled) setRecLoading(false)
          })
      })
      .catch(() => {
        if (cancelled) return
        setNotFound(true)
        setLoading(false)
        setRecLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [videoId, reloadKey])

  // Restore the signed-in user's state for this video and record history.
  useEffect(() => {
    if (!user || !video) return
    let cancelled = false
    repository
      .getUserReaction(user.id, video.id)
      .then((value) => {
        if (!cancelled) setReaction(value)
      })
      .catch(() => {})
    repository
      .getSubscribedChannelIds(user.id)
      .then((ids) => {
        if (!cancelled) setSubscribed(ids.includes(video.channel_id))
      })
      .catch(() => {})
    repository
      .listWatchLater(user.id)
      .then((list) => {
        if (!cancelled) setSaved(list.some((item) => item.id === video.id))
      })
      .catch(() => {})
    repository.recordWatchHistory(user.id, video.id, 0).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [user, video])

  const handleAutoplayChange = useCallback((value: boolean) => {
    setAutoplay(value)
    writeStore('ui:autoplay', value)
  }, [])

  const handleLike = async (value: ReactionValue) => {
    if (!user) {
      showToast('Sign in to like videos')
      return
    }
    if (!video) return
    const previous = reaction
    const next = previous === value ? null : value
    setReaction(next)
    // Optimistic count update; the repository keeps the source of truth.
    setVideo((current) => {
      if (!current) return current
      const likeDelta = (next === 1 ? 1 : 0) - (previous === 1 ? 1 : 0)
      const dislikeDelta = (next === -1 ? 1 : 0) - (previous === -1 ? 1 : 0)
      return {
        ...current,
        likes_count: Math.max(0, current.likes_count + likeDelta),
        dislikes_count: Math.max(0, current.dislikes_count + dislikeDelta),
      }
    })
    try {
      await repository.setVideoReaction(user.id, video.id, next)
    } catch {
      setReaction(previous)
      showToast('Could not save your reaction')
    }
  }

  const handleSubscribe = async () => {
    if (!user) {
      showToast('Sign in to subscribe to channels')
      return
    }
    if (!video) return
    const next = !subscribed
    setSubscribed(next)
    setVideo((current) =>
      current
        ? {
            ...current,
            channel: {
              ...current.channel,
              subscribers_count: Math.max(0, current.channel.subscribers_count + (next ? 1 : -1)),
            },
          }
        : current,
    )
    try {
      await repository.setSubscription(user.id, video.channel_id, next)
      showToast(next ? `Subscribed to ${video.channel.name}` : `Unsubscribed from ${video.channel.name}`)
    } catch {
      setSubscribed(!next)
      showToast('Could not update your subscription')
    }
  }

  const handleSave = () => {
    setMoreOpen(false)
    if (!video) return
    setPickerOpen(true)
  }

  const handleShare = () => {
    setMoreOpen(false)
    setShareOpen(true)
  }

  const handleDownload = () => {
    setMoreOpen(false)
    setDownloadOpen(true)
  }

  const playNext = (showEmptyToast: boolean) => {
    if (!video) return
    const nextQueued = getQueue().find((id) => id !== video.id)
    if (nextQueued) {
      removeFromQueue(nextQueued)
      window.dispatchEvent(new Event('mewtube:queue-changed'))
      navigate(`/watch?v=${encodeURIComponent(nextQueued)}`)
      return
    }
    const nextUp = recommended.find((item) => item.id !== video.id && !item.is_short)
    if (nextUp) {
      navigate(`/watch?v=${encodeURIComponent(nextUp.id)}`)
      return
    }
    if (showEmptyToast) showToast('No next video in the queue or recommendations')
  }

  const handlePlayerEnded = () => {
    if (!autoplay) return
    playNext(false)
  }

  const topicLabel = video
    ? (CATEGORY_LABELS[video.category_id] ??
      video.category_id.replace(/[-_]/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()))
    : 'This topic'

  const filteredRecommended = useMemo(() => {
    if (!video) return recommended
    if (recFilter === 'channel') return recommended.filter((item) => item.channel_id === video.channel_id)
    if (recFilter === 'related') return recommended.filter((item) => item.channel_id !== video.channel_id)
    if (recFilter === 'topic') return recommended.filter((item) => item.category_id === video.category_id)
    return recommended
  }, [recommended, recFilter, video])

  if (loading) return <WatchSkeleton />

  if (notFound || !video) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<VideoOff size={44} strokeWidth={1.5} aria-hidden="true" />}
          title="This video isn't available"
          description="It may have been removed, or the link is wrong."
          action={
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="bg-chip hover:bg-chip-hover text-text h-9 rounded-full px-4 text-sm font-medium"
              >
                Go to Home
              </button>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="bg-text text-bg h-9 rounded-full px-4 text-sm font-medium hover:opacity-90"
              >
                Try again
              </button>
            </div>
          }
        />
      </div>
    )
  }

  return (
    <div data-testid="watch-page" className="mx-auto w-full max-w-[1750px] xl:px-4 xl:pt-5 2xl:px-6">
      <div
        className={
          theater ? 'flex flex-col' : 'flex flex-col xl:flex-row xl:items-start xl:gap-6'
        }
      >
        {/* Main column */}
        <div className="min-w-0 flex-1 xl:max-w-[1100px]">
          <VideoPlayer
            key={video.id}
            src={video.video_url}
            poster={video.thumbnail_url}
            title={video.title}
            durationHint={video.duration_seconds}
            theater={theater}
            onToggleTheater={() => setTheater((value) => !value)}
            autoplay={autoplay}
            onAutoplayChange={handleAutoplayChange}
            onNext={() => playNext(true)}
            onEnded={handlePlayerEnded}
          />

          <div className="px-3 pt-3 sm:px-0">
            <h1
              data-testid="watch-title"
              className="text-text text-xl leading-7 font-bold"
            >
              {video.title}
            </h1>

            {/* Channel + actions */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-3 xl:flex-nowrap">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 xl:flex-none">
                <Link
                  to={`/channel/${encodeURIComponent(video.channel_id)}`}
                  className="flex min-w-0 items-center gap-2.5 rounded-xl"
                >
                  <Avatar src={video.channel.avatar_url} name={video.channel.name} size={40} />
                  <span className="min-w-0 xl:max-w-[172px] 2xl:max-w-none">
                    <span className="text-text flex items-center gap-1 text-base leading-5 font-medium">
                      <span className="truncate">{video.channel.name}</span>
                      {video.channel.is_verified && <VerifiedBadge />}
                    </span>
                    <span
                      data-testid="channel-subscribers"
                      className="text-text-secondary block truncate text-xs leading-4"
                    >
                      {video.channel.handle} • {formatSubscriberCount(video.channel.subscribers_count)}
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleSubscribe}
                  aria-pressed={subscribed}
                  data-testid="subscribe-button"
                  className={`ml-0.5 flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors ${
                    subscribed
                      ? 'bg-chip text-text hover:bg-chip-hover'
                      : 'bg-text text-bg hover:opacity-90'
                  }`}
                >
                  {subscribed && <Bell size={18} aria-hidden="true" />}
                  {subscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              </div>

              <div className="no-scrollbar -mx-3 flex w-[calc(100%+24px)] items-center gap-1 overflow-x-auto px-3 sm:mx-0 sm:w-auto sm:max-w-full sm:px-0">
                <div className="bg-chip flex h-9 shrink-0 items-center rounded-full">
                  <button
                    type="button"
                    onClick={() => void handleLike(1)}
                    aria-pressed={reaction === 1}
                    aria-label={reaction === 1 ? 'Remove like' : 'Like'}
                    data-testid="like-button"
                    className="hover:bg-chip-hover flex h-9 items-center gap-1 rounded-l-full pr-2 pl-2.5 text-sm font-medium transition-colors"
                  >
                    <ThumbsUp
                      size={18}
                      aria-hidden="true"
                      className={reaction === 1 ? 'fill-current' : ''}
                    />
                    <span data-testid="like-count" className="tabular-nums">
                      {formatCompactNumber(video.likes_count)}
                    </span>
                  </button>
                  <span aria-hidden="true" className="bg-divider h-6 w-px" />
                  <button
                    type="button"
                    onClick={() => void handleLike(-1)}
                    aria-pressed={reaction === -1}
                    aria-label={reaction === -1 ? 'Remove dislike' : 'Dislike'}
                    data-testid="dislike-button"
                    className="hover:bg-chip-hover flex h-9 items-center rounded-r-full pr-2.5 pl-1.5 transition-colors"
                  >
                    <ThumbsDown
                      size={18}
                      aria-hidden="true"
                      className={reaction === -1 ? 'fill-current' : ''}
                    />
                  </button>
                </div>

                <ActionPill
                  label="Share"
                  testId="share-button"
                  onClick={handleShare}
                  icon={<Share2 size={18} aria-hidden="true" />}
                />
                <ActionPill
                  label="Save"
                  testId="save-button"
                  pressed={saved}
                  onClick={handleSave}
                  icon={
                    <Bookmark size={18} aria-hidden="true" className={saved ? 'fill-current' : ''} />
                  }
                />
                <ActionPill
                  label="Download"
                  testId="download-button"
                  onClick={handleDownload}
                  icon={<Download size={18} aria-hidden="true" />}
                />

                <div ref={moreRef} className="relative shrink-0">
                  <button
                    type="button"
                    aria-label="More actions"
                    title="More actions"
                    aria-haspopup="menu"
                    aria-expanded={moreOpen}
                    data-testid="watch-more-button"
                    onClick={() => setMoreOpen((value) => !value)}
                    className="bg-chip hover:bg-chip-hover text-text flex size-9 items-center justify-center rounded-full transition-colors"
                  >
                    <MoreVertical size={18} aria-hidden="true" />
                  </button>
                  {moreOpen && (
                    <div
                      role="menu"
                      aria-label="More actions"
                      data-testid="watch-more-menu"
                      className="bg-menu shadow-menu border-divider animate-pop-in absolute top-11 right-0 z-50 w-56 rounded-xl border py-1.5"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="watch-more-save"
                        onClick={handleSave}
                        className="text-text hover:bg-menu-hover flex h-10 w-full items-center gap-3 px-4 text-left text-sm"
                      >
                        <ListVideo size={20} aria-hidden="true" />
                        Save to playlist
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="watch-more-share"
                        onClick={handleShare}
                        className="text-text hover:bg-menu-hover flex h-10 w-full items-center gap-3 px-4 text-left text-sm"
                      >
                        <Share2 size={20} aria-hidden="true" />
                        Share
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="watch-more-download"
                        onClick={handleDownload}
                        className="text-text hover:bg-menu-hover flex h-10 w-full items-center gap-3 px-4 text-left text-sm"
                      >
                        <Download size={20} aria-hidden="true" />
                        Download
                      </button>
                      <hr className="border-divider my-1.5" />
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="watch-more-report"
                        onClick={() => {
                          setMoreOpen(false)
                          showToast('Report sent. Thanks for letting us know.')
                        }}
                        className="text-text hover:bg-menu-hover flex h-10 w-full items-center gap-3 px-4 text-left text-sm"
                      >
                        <Flag size={20} aria-hidden="true" />
                        Report
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3">
              <DescriptionBox video={video} related={recommended.slice(0, 4)} />
            </div>

            <CommentsSection videoId={video.id} commentsCount={video.comments_count} />
          </div>
        </div>

        {/* Up next */}
        <aside
          className={`mt-6 min-w-0 px-3 sm:px-4 ${
            theater ? 'xl:mt-6 xl:px-0' : 'xl:mt-0 xl:w-[390px] xl:shrink-0 xl:px-0'
          }`}
        >
          <QueuePanel
            videos={queueVideos.filter((item) => item.id !== video.id)}
            currentId={video.id}
            onRemove={(id) => {
              removeFromQueue(id)
              window.dispatchEvent(new Event('mewtube:queue-changed'))
            }}
            onClear={() => {
              clearQueue()
              window.dispatchEvent(new Event('mewtube:queue-changed'))
            }}
          />
          <UpNextList
            videos={filteredRecommended}
            loading={recLoading}
            autoplay={autoplay}
            onAutoplayChange={handleAutoplayChange}
            columns={theater}
            filter={recFilter}
            onFilterChange={setRecFilter}
            topicLabel={topicLabel}
          />
        </aside>
      </div>

      {pickerOpen && (
        <PlaylistPicker
          open={pickerOpen}
          video={video}
          onClose={() => setPickerOpen(false)}
          onWatchLaterChange={(next) => setSaved(next)}
        />
      )}
      <ShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        url={appUrl(`/watch?v=${encodeURIComponent(video.id)}`)}
      />
      <DownloadDialog open={downloadOpen} onClose={() => setDownloadOpen(false)} />
    </div>
  )
}
