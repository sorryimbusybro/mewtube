import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import {
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RectangleHorizontal,
  RotateCcw,
  Settings,
  Subtitles,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { formatDuration } from '@/lib/format'
import { useClickOutside } from '@/hooks/useClickOutside'
import { getDefaultPlaybackRate } from '@/features/settings/prefs'

const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const

interface VideoPlayerProps {
  src: string
  poster: string
  title: string
  /** Shown as the total time until the real metadata arrives. */
  durationHint?: number
  theater: boolean
  onToggleTheater: () => void
  /** Called when the video reaches the end (used for autoplay and the queue). */
  onEnded?: () => void
}

interface ControlButtonProps {
  label: string
  onClick: () => void
  active?: boolean
  className?: string
  testId?: string
  children: ReactNode
}

function ControlButton({ label, onClick, active, className = '', testId, children }: ControlButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-testid={testId}
      aria-pressed={active}
      onClick={onClick}
      className={`relative inline-flex size-9 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 active:bg-white/25 sm:size-10 ${className}`}
    >
      {children}
      {active && (
        <span aria-hidden="true" className="bg-accent absolute bottom-1 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full" />
      )}
    </button>
  )
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Custom HTML5 video player with YouTube-style controls:
 * play/pause, seek bar with hover time preview and buffering, volume/mute,
 * time, settings (playback speed + captions placeholder), theater mode and fullscreen.
 *
 * Keyboard shortcuts (when focus is not in a text field):
 *   Space / K  play or pause        J / L  back or forward 10s
 *   F  fullscreen                   M  mute / unmute
 *   Arrow keys seek / volume        0-9  jump to 0%-90%
 */
export function VideoPlayer({
  src,
  poster,
  title,
  durationHint = 0,
  theater,
  onToggleTheater,
  onEnded,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const hideTimerRef = useRef<number | null>(null)
  const flashTimerRef = useRef<number | null>(null)
  const seekingRef = useRef(false)
  const settingsRef = useRef<HTMLDivElement>(null)
  const settingsOpenRef = useRef(false)

  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(durationHint)
  const [buffered, setBuffered] = useState(0)
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(false)
  const [rate, setRate] = useState(() => getDefaultPlaybackRate())
  const [captionsOn, setCaptionsOn] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [hover, setHover] = useState<{ time: number; ratio: number } | null>(null)
  const [seekFlash, setSeekFlash] = useState<{ delta: number; id: number } | null>(null)

  const totalDuration = duration > 0 ? duration : durationHint

  /* ------------------------------ control visibility ------------------------------ */

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  const scheduleHide = useCallback(() => {
    clearHideTimer()
    hideTimerRef.current = window.setTimeout(() => {
      const video = videoRef.current
      if (video && !video.paused && !video.ended && !settingsOpenRef.current) {
        setControlsVisible(false)
        setHover(null)
      }
    }, 2800)
  }, [clearHideTimer])

  const revealControls = useCallback(() => {
    setControlsVisible(true)
    scheduleHide()
  }, [scheduleHide])

  /* ---------------------------------- playback ---------------------------------- */

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (video.paused || video.ended) {
      void video.play().catch(() => {
        // Autoplay can be blocked by the browser; the user can press play again.
      })
    } else {
      video.pause()
    }
  }, [])

  const flashSeek = useCallback((delta: number) => {
    setSeekFlash({ delta, id: Date.now() })
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current)
    flashTimerRef.current = window.setTimeout(() => setSeekFlash(null), 750)
  }, [])

  const seekTo = useCallback((time: number) => {
    const video = videoRef.current
    if (!video) return
    const max = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : Infinity
    const next = clamp(time, 0, max)
    video.currentTime = next
    setCurrentTime(next)
    if (next < (video.duration || Infinity)) setEnded(false)
  }, [])

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current
      if (!video) return
      seekTo(video.currentTime + delta)
      flashSeek(delta)
    },
    [flashSeek, seekTo],
  )

  const toggleMute = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    if (!video.muted && video.volume === 0) video.volume = 0.5
  }, [])

  const changeVolumeBy = useCallback((delta: number) => {
    const video = videoRef.current
    if (!video) return
    const next = clamp(video.volume + delta, 0, 1)
    video.volume = next
    if (next > 0) video.muted = false
  }, [])

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current
    const video = videoRef.current
    if (!container) return
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen()
      } catch {
        // ignore
      }
      return
    }
    if (container.requestFullscreen) {
      try {
        await container.requestFullscreen()
      } catch {
        // Fullscreen can be rejected (for example in an iframe without permission).
      }
    } else if (video) {
      // iOS Safari: only the video element can go fullscreen.
      ;(video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.()
    }
  }, [])

  /* ---------------------------------- effects ---------------------------------- */

  // Reset state when the video source changes.
  useEffect(() => {
    const video = videoRef.current
    setPlaying(false)
    setEnded(false)
    setWaiting(false)
    setError(false)
    setCurrentTime(0)
    setBuffered(0)
    setDuration(durationHint)
    setControlsVisible(true)
    setShowSettings(false)
    setHover(null)
    if (video) {
      video.load()
      video.playbackRate = rate
    }
    // `rate` is applied above on purpose without being a dependency: changing
    // speed must not reload the video.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, durationHint])

  // Track fullscreen changes (also when the user exits with Escape).
  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === containerRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // Keep controls visible while the settings menu is open.
  useEffect(() => {
    settingsOpenRef.current = showSettings
    if (showSettings) {
      setControlsVisible(true)
      clearHideTimer()
    } else {
      scheduleHide()
    }
  }, [showSettings, clearHideTimer, scheduleHide])

  useClickOutside(settingsRef, () => setShowSettings(false), showSettings)

  // Clear timers on unmount.
  useEffect(
    () => () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current)
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current)
    },
    [],
  )

  // Keyboard shortcuts.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
      const key = event.key.toLowerCase()
      // Let buttons keep their native Space/Enter behavior.
      if (key === ' ' && (tag === 'BUTTON' || tag === 'A')) return
      const video = videoRef.current
      if (!video) return

      if (key === ' ' || key === 'k') {
        event.preventDefault()
        togglePlay()
      } else if (key === 'j') {
        event.preventDefault()
        seekBy(-10)
      } else if (key === 'l') {
        event.preventDefault()
        seekBy(10)
      } else if (key === 'f') {
        event.preventDefault()
        void toggleFullscreen()
      } else if (key === 'm') {
        event.preventDefault()
        toggleMute()
      } else if (key === 'arrowleft') {
        event.preventDefault()
        seekBy(-5)
      } else if (key === 'arrowright') {
        event.preventDefault()
        seekBy(5)
      } else if (key === 'arrowup') {
        event.preventDefault()
        changeVolumeBy(0.05)
      } else if (key === 'arrowdown') {
        event.preventDefault()
        changeVolumeBy(-0.05)
      } else if (/^[0-9]$/.test(key) && Number.isFinite(video.duration) && video.duration > 0) {
        event.preventDefault()
        seekTo((video.duration * Number(key)) / 10)
      }
      revealControls()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [togglePlay, seekBy, toggleFullscreen, toggleMute, changeVolumeBy, seekTo, revealControls])

  /* ------------------------------ progress dragging ------------------------------ */

  const pointerRatio = (clientX: number): number | null => {
    const el = progressRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return null
    return clamp((clientX - rect.left) / rect.width, 0, 1)
  }

  const handleProgressPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!totalDuration) return
    event.currentTarget.setPointerCapture(event.pointerId)
    seekingRef.current = true
    const ratio = pointerRatio(event.clientX)
    if (ratio !== null) seekTo(ratio * totalDuration)
  }

  const handleProgressPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const ratio = pointerRatio(event.clientX)
    if (ratio === null) return
    if (totalDuration) setHover({ ratio, time: ratio * totalDuration })
    if (seekingRef.current && totalDuration) seekTo(ratio * totalDuration)
  }

  const handleProgressPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    seekingRef.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleProgressKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      event.stopPropagation()
      seekBy(-5)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      event.stopPropagation()
      seekBy(5)
    } else if (event.key === 'Home') {
      event.preventDefault()
      seekTo(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      seekTo(totalDuration)
    }
  }

  /* ------------------------------------ render ------------------------------------ */

  const playedPercent = totalDuration > 0 ? clamp((currentTime / totalDuration) * 100, 0, 100) : 0
  const bufferedPercent =
    totalDuration > 0 ? clamp((buffered / totalDuration) * 100, playedPercent, 100) : 0
  const activeVolume = muted ? 0 : volume
  const showControls = controlsVisible || !playing || showSettings
  const isLocalBlob = src.startsWith('blob:')

  return (
    <div
      ref={containerRef}
      data-testid="video-player"
      data-playing={playing ? 'true' : 'false'}
      onMouseMove={revealControls}
      onTouchStart={revealControls}
      onMouseLeave={() => {
        if (playing) setHover(null)
      }}
      className={`group/player relative w-full overflow-hidden bg-black select-none ${
        isFullscreen ? 'h-full' : 'aspect-video'
      } ${theater ? '' : 'xl:rounded-xl'}`}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        preload="metadata"
        playsInline
        onClick={togglePlay}
        onDoubleClick={() => void toggleFullscreen()}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const real = event.currentTarget.duration
          if (Number.isFinite(real) && real > 0) setDuration(real)
        }}
        onDurationChange={(event) => {
          const real = event.currentTarget.duration
          if (Number.isFinite(real) && real > 0) setDuration(real)
        }}
        onProgress={(event) => {
          const video = event.currentTarget
          if (video.buffered.length > 0) setBuffered(video.buffered.end(video.buffered.length - 1))
        }}
        onPlay={() => {
          setPlaying(true)
          setEnded(false)
          scheduleHide()
        }}
        onPause={() => {
          setPlaying(false)
          setControlsVisible(true)
          clearHideTimer()
        }}
        onPlaying={() => {
          setWaiting(false)
          setPlaying(true)
        }}
        onWaiting={() => setWaiting(true)}
        onCanPlay={() => setWaiting(false)}
        onEnded={() => {
          setPlaying(false)
          setEnded(true)
          setControlsVisible(true)
          setWaiting(false)
          onEnded?.()
        }}
        onVolumeChange={(event) => {
          setVolume(event.currentTarget.volume)
          setMuted(event.currentTarget.muted)
        }}
        onError={() => {
          setError(true)
          setWaiting(false)
          setPlaying(false)
        }}
        data-testid="video-element"
        className="h-full w-full bg-black object-contain"
      />

      {/* Buffering spinner */}
      {waiting && !error && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <Loader2 size={52} className="animate-spin text-white" aria-label="Loading video" />
        </div>
      )}

      {/* Center play / replay button */}
      {!playing && !waiting && !error && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <button
            type="button"
            aria-label={ended ? 'Replay' : 'Play'}
            title={ended ? 'Replay (k)' : 'Play (k)'}
            data-testid="player-center-play"
            onClick={togglePlay}
            className="pointer-events-auto flex size-16 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
          >
            {ended ? (
              <RotateCcw size={30} aria-hidden="true" />
            ) : (
              <Play size={34} fill="currentColor" aria-hidden="true" className="ml-1" />
            )}
          </button>
        </div>
      )}

      {/* Seek flash (J / L / arrows) */}
      {seekFlash && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span className="animate-fade-in flex items-center gap-1.5 rounded-full bg-black/70 px-4 py-2.5 text-sm font-medium text-white">
            <RotateCcw
              size={18}
              aria-hidden="true"
              className={seekFlash.delta > 0 ? '-scale-x-100' : ''}
            />
            {seekFlash.delta > 0 ? '+' : '−'}
            {Math.abs(seekFlash.delta)} seconds
          </span>
        </div>
      )}

      {/* Captions placeholder */}
      {captionsOn && !error && (
        <div className="pointer-events-none absolute inset-x-0 bottom-20 z-10 flex justify-center px-4">
          <span
            data-testid="captions-placeholder"
            className="rounded bg-black/80 px-2.5 py-1 text-center text-sm leading-5 text-white"
          >
            Captions are not available for this sample video.
          </span>
        </div>
      )}

      {/* Title bar in fullscreen */}
      {isFullscreen && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/70 to-transparent p-4 text-white">
          <p className="truncate text-base font-medium">{title}</p>
        </div>
      )}

      {/* Error overlay */}
      {error && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center text-white">
          <p className="text-base font-medium">
            {isLocalBlob ? 'This local demo upload is no longer available' : 'This video could not be loaded.'}
          </p>
          <p className="max-w-xs text-xs leading-5 text-white/70">
            {isLocalBlob
              ? 'The file was stored as a temporary link for the upload tab only. Reloading removed it. Upload the file again, or publish it with a video URL so it keeps working.'
              : 'Check your internet connection, or try another video.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setError(false)
              videoRef.current?.load()
            }}
            className="h-9 rounded-full bg-white/15 px-4 text-sm font-medium hover:bg-white/25"
          >
            Try again
          </button>
        </div>
      )}

      {/* Bottom gradient + controls */}
      {!error && (
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/40 to-transparent pt-14 transition-opacity duration-200 ${
            showControls ? 'opacity-100' : 'opacity-0 group-focus-within/player:opacity-100'
          }`}
          data-testid="player-controls"
        >
          <div className="pointer-events-auto text-white">
            {/* Progress bar */}
            <div
              ref={progressRef}
              role="slider"
              tabIndex={0}
              aria-label="Seek"
              aria-valuemin={0}
              aria-valuemax={Math.round(totalDuration)}
              aria-valuenow={Math.round(currentTime)}
              aria-valuetext={`${formatDuration(currentTime)} of ${formatDuration(totalDuration)}`}
              data-testid="player-progress"
              onPointerDown={handleProgressPointerDown}
              onPointerMove={handleProgressPointerMove}
              onPointerUp={handleProgressPointerUp}
              onPointerCancel={handleProgressPointerUp}
              onPointerLeave={() => {
                if (!seekingRef.current) setHover(null)
              }}
              onKeyDown={handleProgressKeyDown}
              className="group/progress relative mx-1 flex h-4 cursor-pointer touch-none items-center outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:mx-2"
            >
              <div className="relative h-1 w-full rounded-full bg-white/25 transition-[height] duration-100 group-hover/progress:h-[5px]">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-white/45"
                  style={{ width: `${bufferedPercent}%` }}
                />
                <div
                  data-testid="player-progress-played"
                  className="bg-accent absolute inset-y-0 left-0 rounded-full"
                  style={{ width: `${playedPercent}%` }}
                />
                <span
                  aria-hidden="true"
                  className="bg-accent absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full transition-transform group-hover/progress:scale-100"
                  style={{ left: `${playedPercent}%` }}
                />
              </div>
              {hover && (
                <span
                  className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded bg-black/85 px-1.5 py-0.5 text-xs text-white tabular-nums"
                  style={{ left: `${hover.ratio * 100}%` }}
                >
                  {formatDuration(hover.time)}
                </span>
              )}
            </div>

            {/* Buttons row */}
            <div className="flex items-center gap-0.5 px-1 pb-0.5 sm:gap-1 sm:px-2">
              <ControlButton
                label={playing ? 'Pause (k)' : ended ? 'Replay (k)' : 'Play (k)'}
                onClick={togglePlay}
                testId="player-play-toggle"
              >
                {playing ? (
                  <Pause size={24} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Play size={24} fill="currentColor" aria-hidden="true" />
                )}
              </ControlButton>

              {/* Volume */}
              <div className="group/vol flex items-center">
                <ControlButton
                  label={muted || volume === 0 ? 'Unmute (m)' : 'Mute (m)'}
                  onClick={toggleMute}
                  testId="player-mute"
                >
                  {muted || volume === 0 ? (
                    <VolumeX size={24} aria-hidden="true" />
                  ) : volume < 0.5 ? (
                    <Volume1 size={24} aria-hidden="true" />
                  ) : (
                    <Volume2 size={24} aria-hidden="true" />
                  )}
                </ControlButton>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={activeVolume}
                  aria-label="Volume"
                  data-testid="player-volume"
                  onChange={(event) => {
                    const video = videoRef.current
                    if (!video) return
                    const next = Number(event.target.value)
                    video.volume = next
                    video.muted = next === 0
                  }}
                  className="range-player h-1 w-0 cursor-pointer opacity-0 transition-all duration-150 group-focus-within/vol:w-16 group-focus-within/vol:opacity-100 group-hover/vol:w-16 group-hover/vol:opacity-100"
                />
              </div>

              <span
                data-testid="player-time"
                className="ml-1 text-xs font-medium text-white tabular-nums sm:text-[13px]"
              >
                {formatDuration(currentTime)} / {formatDuration(totalDuration)}
              </span>

              <div className="flex-1" />

              {/* Captions placeholder toggle */}
              <ControlButton
                label={captionsOn ? 'Turn off subtitles/CC' : 'Turn on subtitles/CC'}
                onClick={() => setCaptionsOn((value) => !value)}
                active={captionsOn}
                testId="player-cc"
              >
                <Subtitles size={22} aria-hidden="true" />
              </ControlButton>

              {/* Settings */}
              <div ref={settingsRef} className="relative">
                <ControlButton
                  label="Settings"
                  onClick={() => setShowSettings((value) => !value)}
                  active={showSettings}
                  testId="player-settings"
                >
                  <Settings
                    size={22}
                    aria-hidden="true"
                    className={`transition-transform duration-200 ${showSettings ? 'rotate-45' : ''}`}
                  />
                </ControlButton>

                {showSettings && (
                  <div
                    role="menu"
                    aria-label="Player settings"
                    data-testid="player-settings-menu"
                    className="animate-pop-in shadow-menu absolute right-0 bottom-12 w-64 max-w-[calc(100vw-16px)] rounded-xl bg-black/90 p-2 text-white backdrop-blur-sm"
                  >
                    <p className="px-2 pt-1 pb-2 text-sm font-medium">Playback speed</p>
                    <div
                      role="group"
                      aria-label="Playback speed"
                      className="grid grid-cols-4 gap-1"
                    >
                      {PLAYBACK_RATES.map((value) => (
                        <button
                          key={value}
                          type="button"
                          role="menuitemradio"
                          aria-checked={rate === value}
                          data-testid={`player-speed-${value}`}
                          onClick={() => {
                            const video = videoRef.current
                            if (video) video.playbackRate = value
                            setRate(value)
                          }}
                          className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                            rate === value
                              ? 'bg-white text-black'
                              : 'bg-white/10 hover:bg-white/20'
                          }`}
                        >
                          {value === 1 ? 'Normal' : value}
                        </button>
                      ))}
                    </div>
                    <hr className="my-2 border-white/15" />
                    <button
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={captionsOn}
                      data-testid="player-settings-captions"
                      onClick={() => setCaptionsOn((value) => !value)}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-white/10"
                    >
                      <span className="flex items-center gap-2">
                        <Subtitles size={18} aria-hidden="true" />
                        Subtitles/CC
                      </span>
                      <span
                        className={`text-xs font-medium ${captionsOn ? 'text-link' : 'text-white/60'}`}
                      >
                        {captionsOn ? 'On' : 'Off'}
                      </span>
                    </button>
                    <div className="flex items-center justify-between rounded-lg px-2 py-2 text-sm text-white/70">
                      <span>Quality</span>
                      <span className="text-xs">720p HD (sample)</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Theater mode (desktop wide screens only) */}
              <ControlButton
                label={theater ? 'Exit theater mode (t)' : 'Theater mode (t)'}
                onClick={onToggleTheater}
                active={theater}
                testId="player-theater"
                className="hidden xl:inline-flex"
              >
                <RectangleHorizontal size={22} aria-hidden="true" />
              </ControlButton>

              {/* Fullscreen */}
              <ControlButton
                label={isFullscreen ? 'Exit full screen (f)' : 'Full screen (f)'}
                onClick={() => void toggleFullscreen()}
                active={isFullscreen}
                testId="player-fullscreen"
              >
                {isFullscreen ? (
                  <Minimize size={22} aria-hidden="true" />
                ) : (
                  <Maximize size={22} aria-hidden="true" />
                )}
              </ControlButton>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
