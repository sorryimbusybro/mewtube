import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronDown, ChevronUp, MessageCircle, Share2, ThumbsDown, ThumbsUp, Volume2, VolumeX } from 'lucide-react'
import type { ReactionValue, VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { formatCompactNumber } from '@/lib/format'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { Clapperboard } from 'lucide-react'

interface ShortSlideProps {
  video: VideoWithChannel
  active: boolean
  reaction: ReactionValue | null
  likesCount: number
  onLike: (video: VideoWithChannel) => void
  onDislike: (video: VideoWithChannel) => void
  onShare: (video: VideoWithChannel) => void
  onEnded: () => void
}

function ShortSlide({ video, active, reaction, likesCount, onLike, onDislike, onShare, onEnded }: ShortSlideProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    if (active) {
      el.currentTime = 0
      el.play().then(
        () => setPlaying(true),
        () => setPlaying(false),
      )
    } else {
      el.pause()
      setPlaying(false)
    }
  }, [active])

  const togglePlay = () => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) {
      void el.play()
      setPlaying(true)
    } else {
      el.pause()
      setPlaying(false)
    }
  }

  const toggleMute = () => {
    const el = videoRef.current
    if (!el) return
    el.muted = !muted
    setMuted(!muted)
  }

  return (
    <div
      data-testid="short-slide"
      data-video-id={video.id}
      className="relative flex h-full w-full snap-start snap-always items-center justify-center bg-black"
    >
      <div className="relative h-full max-w-full overflow-hidden bg-black sm:aspect-[9/16] sm:rounded-xl">
        <video
          ref={videoRef}
          src={video.video_url}
          poster={video.thumbnail_url}
          muted={muted}
          loop
          playsInline
          preload={active ? 'auto' : 'metadata'}
          onClick={togglePlay}
          onEnded={onEnded}
          className="h-full w-full object-contain sm:object-cover"
          data-testid="short-video"
        />

        {!playing && (
          <button
            type="button"
            aria-label="Play short"
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center"
          >
            <span className="flex size-16 items-center justify-center rounded-full bg-black/60 text-white">
              ▶
            </span>
          </button>
        )}

        {/* Right action rail */}
        <div className="absolute right-2 bottom-6 flex flex-col items-center gap-4 text-white">
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              aria-label={reaction === 1 ? 'Remove like' : 'Like this short'}
              aria-pressed={reaction === 1}
              data-testid="shorts-like"
              onClick={() => onLike(video)}
              className="flex size-11 items-center justify-center rounded-full bg-black/50 hover:bg-black/70"
            >
              <ThumbsUp size={22} aria-hidden="true" className={reaction === 1 ? 'fill-current' : ''} />
            </button>
            <span className="text-xs font-medium tabular-nums">{formatCompactNumber(likesCount)}</span>
          </div>
          <button
            type="button"
            aria-label={reaction === -1 ? 'Remove dislike' : 'Dislike this short'}
            aria-pressed={reaction === -1}
            onClick={() => onDislike(video)}
            className="flex size-11 items-center justify-center rounded-full bg-black/50 hover:bg-black/70"
          >
            <ThumbsDown size={22} aria-hidden="true" className={reaction === -1 ? 'fill-current' : ''} />
          </button>
          <Link
            to={`/watch?v=${encodeURIComponent(video.id)}#comments`}
            aria-label="Comments"
            data-testid="shorts-comments"
            className="flex flex-col items-center gap-1"
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-black/50 hover:bg-black/70">
              <MessageCircle size={22} aria-hidden="true" />
            </span>
            <span className="text-xs font-medium tabular-nums">
              {formatCompactNumber(video.comments_count)}
            </span>
          </Link>
          <button
            type="button"
            aria-label="Share this short"
            data-testid="shorts-share"
            onClick={() => onShare(video)}
            className="flex size-11 items-center justify-center rounded-full bg-black/50 hover:bg-black/70"
          >
            <Share2 size={22} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={muted ? 'Unmute' : 'Mute'}
            onClick={toggleMute}
            className="flex size-11 items-center justify-center rounded-full bg-black/50 hover:bg-black/70"
          >
            {muted ? <VolumeX size={22} aria-hidden="true" /> : <Volume2 size={22} aria-hidden="true" />}
          </button>
        </div>

        {/* Bottom-left info */}
        <div className="absolute inset-x-2 bottom-4 max-w-[calc(100%-76px)] text-white">
          <Link
            to={`/channel/${encodeURIComponent(video.channel_id)}`}
            className="flex w-fit items-center gap-2"
          >
            <Avatar src={video.channel.avatar_url} name={video.channel.name} size={32} />
            <span className="flex items-center gap-1 text-sm font-medium">
              {video.channel.name}
              {video.channel.is_verified && <VerifiedBadge size={12} />}
            </span>
          </Link>
          <p className="mt-2 line-clamp-2 text-sm leading-5 font-medium">{video.title}</p>
        </div>
      </div>
    </div>
  )
}

/** /shorts and /shorts/:shortId — vertical, snap-scrolling short player. */
export function ShortsPage() {
  const { shortId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showToast } = useToast()
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [shorts, setShorts] = useState<VideoWithChannel[]>([])
  const [loading, setLoading] = useState(true)
  const [activeIndex, setActiveIndex] = useState(0)
  const [reactions, setReactions] = useState<Record<string, ReactionValue>>({})
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({})

  useEffect(() => {
    let cancelled = false
    repository
      .listShorts()
      .then((list) => {
        if (cancelled) return
        setShorts(list)
        setLikeCounts(Object.fromEntries(list.map((v) => [v.id, v.likes_count])))
        const start = shortId ? list.findIndex((v) => v.id === shortId) : 0
        if (start > 0) {
          setActiveIndex(start)
          window.setTimeout(() => {
            const scroller = scrollerRef.current
            if (scroller) scroller.scrollTop = start * scroller.clientHeight
          }, 50)
        }
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setShorts([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [shortId])

  useEffect(() => {
    if (!user) {
      setReactions({})
      return
    }
    let cancelled = false
    Promise.all(
      shorts.map(async (short) => [short.id, await repository.getUserReaction(user.id, short.id)] as const),
    )
      .then((entries) => {
        if (cancelled) return
        const map: Record<string, ReactionValue> = {}
        for (const [id, value] of entries) if (value !== null) map[id] = value
        setReactions(map)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [user, shorts])

  const handleReaction = useCallback(
    async (video: VideoWithChannel, value: ReactionValue) => {
      if (!user) {
        showToast('Sign in to like Shorts')
        return
      }
      const previous = reactions[video.id] ?? null
      const next = previous === value ? null : value
      setReactions((map) => {
        const copy = { ...map }
        if (next === null) delete copy[video.id]
        else copy[video.id] = next
        return copy
      })
      setLikeCounts((counts) => ({
        ...counts,
        [video.id]: Math.max(
          0,
          (counts[video.id] ?? video.likes_count) + (next === 1 ? 1 : 0) - (previous === 1 ? 1 : 0),
        ),
      }))
      try {
        await repository.setVideoReaction(user.id, video.id, next)
      } catch {
        setReactions((map) => ({ ...map, [video.id]: previous ?? (undefined as unknown as ReactionValue) }))
        showToast('Could not save your reaction')
      }
    },
    [user, reactions, showToast],
  )

  const handleShare = async (video: VideoWithChannel) => {
    const url = `${window.location.origin}/shorts/${encodeURIComponent(video.id)}`
    try {
      await navigator.clipboard.writeText(url)
      showToast('Short link copied to clipboard')
    } catch {
      showToast('Copy the link from the address bar')
    }
  }

  const onScroll = () => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const index = Math.round(scroller.scrollTop / Math.max(1, scroller.clientHeight))
    if (index !== activeIndex && index >= 0 && index < shorts.length) {
      setActiveIndex(index)
      const active = shorts[index]
      if (active && shortId !== active.id) {
        navigate(`/shorts/${encodeURIComponent(active.id)}`, { replace: true })
      }
    }
  }

  const scrollToIndex = (index: number) => {
    const scroller = scrollerRef.current
    if (!scroller || index < 0 || index >= shorts.length) return
    scroller.scrollTo({ top: index * scroller.clientHeight, behavior: 'smooth' })
  }

  if (loading) {
    return (
      <div className="flex h-[calc(100dvh-120px)] items-center justify-center bg-black md:h-[calc(100dvh-56px)]" aria-busy="true">
        <div className="skeleton h-full w-full max-w-[420px] sm:aspect-[9/16] sm:h-[90%] sm:rounded-xl" />
      </div>
    )
  }

  if (shorts.length === 0) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<Clapperboard size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="No Shorts yet"
          description="Short vertical videos will show up here."
        />
      </div>
    )
  }

  return (
    <div data-testid="shorts-page" className="relative bg-black">
      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className="no-scrollbar h-[calc(100dvh-120px)] snap-y snap-mandatory overflow-y-auto md:h-[calc(100dvh-56px)]"
      >
        {shorts.map((short, index) => (
          <div key={short.id} className="h-full w-full">
            <ShortSlide
              video={short}
              active={index === activeIndex}
              reaction={reactions[short.id] ?? null}
              likesCount={likeCounts[short.id] ?? short.likes_count}
              onLike={(video) => void handleReaction(video, 1)}
              onDislike={(video) => void handleReaction(video, -1)}
              onShare={(video) => void handleShare(video)}
              onEnded={() => {
                if (index + 1 < shorts.length) scrollToIndex(index + 1)
              }}
            />
          </div>
        ))}
      </div>

      {/* Up/down arrows */}
      <div className="absolute right-3 top-1/2 hidden -translate-y-1/2 flex-col gap-3 md:flex">
        <button
          type="button"
          aria-label="Previous short"
          data-testid="shorts-up"
          onClick={() => scrollToIndex(activeIndex - 1)}
          disabled={activeIndex === 0}
          className="flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-30"
        >
          <ChevronUp size={24} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Next short"
          data-testid="shorts-down"
          onClick={() => scrollToIndex(activeIndex + 1)}
          disabled={activeIndex >= shorts.length - 1}
          className="flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-30"
        >
          <ChevronDown size={24} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
