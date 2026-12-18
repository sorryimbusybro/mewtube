import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  MessageCircle,
  Play,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { ReactionValue, VideoWithChannel } from '@/types'
import { repository } from '@/lib/data'
import { appUrl } from '@/lib/url'
import { formatCompactNumber } from '@/lib/format'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState } from '@/components/ui/EmptyState'
import { VerifiedBadge } from '@/components/ui/VerifiedBadge'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'

interface ShortSlideProps {
  video: VideoWithChannel
  active: boolean
  reaction: ReactionValue | null
  likesCount: number
  onLike: (video: VideoWithChannel) => void
  onDislike: (video: VideoWithChannel) => void
  onShare: (video: VideoWithChannel) => void
}

function ShortSlide({ video, active, reaction, likesCount, onLike, onDislike, onShare }: ShortSlideProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [starting, setStarting] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    if (active) {
      // The next slide is already mounted and preloaded. Do not change `preload`
      // or swap the poster here: that causes the one-second flash on swipe.
      // Do not seek to 0 on activation: looping handles repeats, and we only
      // reset the playhead when the previous playback actually ended.
      if (el.ended) {
        try {
          el.currentTime = 0
        } catch {
          // Ignore seek errors before metadata is ready.
        }
      }
      setStarting(true)
      const playPromise = el.play()
      if (playPromise) {
        playPromise.then(
          () => {
            setStarting(false)
            setPlaying(true)
          },
          () => {
            setStarting(false)
            setPlaying(false)
          },
        )
      } else {
        setStarting(false)
        setPlaying(true)
      }
    } else {
      el.pause()
      setPlaying(false)
      setStarting(false)
    }
  }, [active])

  const togglePlay = () => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) {
      setStarting(true)
      const playPromise = el.play()
      if (playPromise) {
        playPromise.then(
          () => {
            setStarting(false)
            setPlaying(true)
          },
          () => {
            setStarting(false)
            setPlaying(false)
          },
        )
      } else {
        setStarting(false)
        setPlaying(true)
      }
    } else {
      el.pause()
      setPlaying(false)
    }
  }

  const toggleMute = () => {
    const el = videoRef.current
    if (!el) return
    el.muted = !el.muted
    setMuted(el.muted)
  }

  const showPlayOverlay = active && !playing && !starting

  return (
    <div
      data-testid="short-slide"
      data-video-id={video.id}
      className="relative flex h-full w-full snap-start snap-always items-center justify-center bg-black"
    >
      <div className="relative h-full max-w-full overflow-hidden bg-black sm:aspect-[9/16] sm:h-[calc(100%-24px)] sm:rounded-xl">
        <video
          ref={videoRef}
          src={video.video_url}
          muted={muted}
          loop
          playsInline
          disablePictureInPicture
          preload="auto"
          onClick={togglePlay}
          onPlaying={() => {
            setPlaying(true)
            setStarting(false)
          }}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(event) => {
            const el = event.currentTarget
            if (Number.isFinite(el.duration) && el.duration > 0) {
              setProgress(Math.min(100, (el.currentTime / el.duration) * 100))
            }
          }}
          onError={() => {
            setPlaying(false)
            setStarting(false)
          }}
          className="h-full w-full object-contain sm:object-cover"
          data-testid="short-video"
        />

        {/* Thin progress line, like YouTube Shorts */}
        <span
          aria-hidden="true"
          data-testid="short-progress"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[3px] bg-white/20"
        >
          <span className="block h-full bg-white transition-[width] duration-150" style={{ width: `${progress}%` }} />
        </span>

        {showPlayOverlay && (
          <button
            type="button"
            aria-label="Play short"
            data-testid="short-play-overlay"
            onClick={togglePlay}
            className="absolute inset-0 z-[1] flex items-center justify-center"
          >
            <span className="flex size-16 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70">
              <Play size={32} fill="currentColor" aria-hidden="true" className="ml-1" />
            </span>
          </button>
        )}

        {/* Right action rail */}
        <div className="absolute right-2 bottom-6 z-10 flex flex-col items-center gap-3 text-white">
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              aria-label={reaction === 1 ? 'Remove like' : 'Like this short'}
              aria-pressed={reaction === 1}
              data-testid="shorts-like"
              onClick={() => onLike(video)}
              className="flex size-11 items-center justify-center rounded-full bg-black/45 transition-colors hover:bg-black/65 sm:size-12"
            >
              <ThumbsUp size={22} aria-hidden="true" className={reaction === 1 ? 'fill-current' : ''} />
            </button>
            <span className="text-xs font-medium tabular-nums">{formatCompactNumber(likesCount)}</span>
          </div>
          <button
            type="button"
            aria-label={reaction === -1 ? 'Remove dislike' : 'Dislike this short'}
            aria-pressed={reaction === -1}
            data-testid="shorts-dislike"
            onClick={() => onDislike(video)}
            className="flex size-11 items-center justify-center rounded-full bg-black/45 transition-colors hover:bg-black/65 sm:size-12"
          >
            <ThumbsDown size={22} aria-hidden="true" className={reaction === -1 ? 'fill-current' : ''} />
          </button>
          <Link
            to={`/watch?v=${encodeURIComponent(video.id)}#comments`}
            aria-label="Comments"
            data-testid="shorts-comments"
            className="flex flex-col items-center gap-1"
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-black/45 transition-colors hover:bg-black/65 sm:size-12">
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
            className="flex size-11 items-center justify-center rounded-full bg-black/45 transition-colors hover:bg-black/65 sm:size-12"
          >
            <Share2 size={22} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={muted ? 'Unmute' : 'Mute'}
            data-testid="shorts-mute"
            onClick={toggleMute}
            className="flex size-11 items-center justify-center rounded-full bg-black/45 transition-colors hover:bg-black/65 sm:size-12"
          >
            {muted ? <VolumeX size={22} aria-hidden="true" /> : <Volume2 size={22} aria-hidden="true" />}
          </button>
        </div>

        {/* Bottom-left info */}
        <div className="absolute inset-x-3 bottom-5 z-10 max-w-[calc(100%-78px)] text-white">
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
  const activeIndexRef = useRef(0)
  const shortIdRef = useRef(shortId)
  const initialShortIdRef = useRef(shortId)
  const navigateRef = useRef(navigate)
  const didInitRedirectRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const settleTimerRef = useRef<number | null>(null)
  const [shorts, setShorts] = useState<VideoWithChannel[]>([])
  const [loading, setLoading] = useState(true)
  const [activeIndex, setActiveIndex] = useState(0)
  const [reactions, setReactions] = useState<Record<string, ReactionValue>>({})
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({})

  shortIdRef.current = shortId

  useEffect(() => {
    navigateRef.current = navigate
  }, [navigate])

  // Load the list once. URL changes from swiping must not refetch the list or
  // reset the scroll position — that was the flash on every swipe.
  useEffect(() => {
    let cancelled = false
    repository
      .listShorts()
      .then((list) => {
        if (cancelled) return
        if (list.length === 0) {
          setShorts([])
          setLoading(false)
          return
        }
        const requested = initialShortIdRef.current
        const found = requested ? list.findIndex((v) => v.id === requested) : -1
        const start = found >= 0 ? found : 0
        activeIndexRef.current = start
        setActiveIndex(start)
        setLikeCounts(Object.fromEntries(list.map((v) => [v.id, v.likes_count])))
        setShorts(list)
        setLoading(false)
        // Redirect to the first short only on the initial mount when no valid
        // short id was present. Never do this again after mount.
        if ((!requested || found < 0) && !didInitRedirectRef.current) {
          didInitRedirectRef.current = true
          navigateRef.current(`/shorts/${encodeURIComponent(list[0].id)}`, { replace: true })
        }
      })
      .catch(() => {
        if (cancelled) return
        setShorts([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Put the deep-linked short in place before the first paint of the list.
  useLayoutEffect(() => {
    if (loading || shorts.length === 0) return
    const scroller = scrollerRef.current
    if (!scroller) return
    const index = Math.max(0, Math.min(shorts.length - 1, activeIndexRef.current))
    if (index > 0) scroller.scrollTop = index * scroller.clientHeight
  }, [loading, shorts.length])

  // External URL changes (sidebar link, back/forward) jump without rebuilding.
  // Ignore a param value this page just wrote during a settled swipe, and ignore
  // a re-render that carries the same param, so scroll cannot jump back.
  // External URL changes (sidebar link, back/forward) jump without rebuilding.
  // Base the check on the actual current shortId param and the active short id,
  // not on an initial ref, so a swipe that already updated activeIndex is ignored.
  useEffect(() => {
    if (loading || shorts.length === 0) return
    const target = shortId ?? shorts[0]?.id
    if (!target) return
    const activeShortId = shorts[activeIndexRef.current]?.id
    if (target === activeShortId) return
    const scroller = scrollerRef.current
    const index = shorts.findIndex((v) => v.id === target)
    if (index < 0) return
    activeIndexRef.current = index
    setActiveIndex(index)
    if (scroller) scroller.scrollTop = index * scroller.clientHeight
  }, [shortId, loading, shorts])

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

  useEffect(
    () => () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current)
    },
    [],
  )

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
        setReactions((map) => {
          const copy = { ...map }
          if (previous === null) delete copy[video.id]
          else copy[video.id] = previous
          return copy
        })
        showToast('Could not save your reaction')
      }
    },
    [user, reactions, showToast],
  )

  const handleShare = async (video: VideoWithChannel) => {
    const url = appUrl(`/shorts/${encodeURIComponent(video.id)}`)
    try {
      await navigator.clipboard.writeText(url)
      showToast('Short link copied to clipboard')
    } catch {
      showToast('Copy the link from the address bar')
    }
  }

    const settleActive = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
      settleTimerRef.current = null
    }
    const scroller = scrollerRef.current
    if (!scroller || shorts.length === 0) return
    const raw = Math.round(scroller.scrollTop / Math.max(1, scroller.clientHeight))
    const index = Math.max(0, Math.min(shorts.length - 1, raw))
    if (index === activeIndexRef.current) return
    activeIndexRef.current = index
    setActiveIndex(index)
    const active = shorts[index]
    if (active && shortIdRef.current !== active.id) {
      navigate(`/shorts/${encodeURIComponent(active.id)}`, { replace: true })
    }
  }, [navigate, shorts])

  const handleScroll = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
    }
    settleTimerRef.current = window.setTimeout(settleActive, 120)
  }, [settleActive])

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const onScrollEnd = () => settleActive()
    scroller.addEventListener('scrollend', onScrollEnd)
    return () => scroller.removeEventListener('scrollend', onScrollEnd)
  }, [settleActive, shorts.length])

  const scrollToIndex = useCallback(
    (index: number) => {
      const scroller = scrollerRef.current
      if (!scroller || index < 0 || index >= shorts.length) return
      scroller.scrollTo({ top: index * scroller.clientHeight, behavior: 'smooth' })
    },
    [shorts.length],
  )

  // Keyboard up/down support on desktop and with a hardware keyboard.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
      if (event.key === 'ArrowDown' || event.key === 'PageDown') {
        event.preventDefault()
        scrollToIndex(activeIndexRef.current + 1)
      } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
        event.preventDefault()
        scrollToIndex(activeIndexRef.current - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [scrollToIndex])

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
        onScroll={handleScroll}
        data-testid="shorts-scroller"
        className="no-scrollbar h-[calc(100dvh-120px)] touch-pan-y snap-y snap-mandatory overflow-y-auto overscroll-contain md:h-[calc(100dvh-56px)]"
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
          className="flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 disabled:opacity-30"
        >
          <ChevronUp size={24} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Next short"
          data-testid="shorts-down"
          onClick={() => scrollToIndex(activeIndex + 1)}
          disabled={activeIndex >= shorts.length - 1}
          className="flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 disabled:opacity-30"
        >
          <ChevronDown size={24} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
