import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Upload, VideoOff } from 'lucide-react'
import type { Category, PlaylistSummary, VideoVisibility } from '@/types'
import { repository } from '@/lib/data'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'

interface PickedFile {
  file: File
  previewUrl: string
}

function readDuration(src: string): Promise<number> {
  return new Promise((resolve) => {
    const video = document.createElement('video')
    let done = false
    const finish = (value: number) => {
      if (done) return
      done = true
      video.removeAttribute('src')
      video.load()
      resolve(value)
    }
    video.preload = 'metadata'
    video.onloadedmetadata = () => finish(Number.isFinite(video.duration) ? Math.round(video.duration) : 0)
    video.onerror = () => finish(0)
    window.setTimeout(() => finish(0), 6000)
    video.src = src
  })
}

const inputClass =
  'h-10 w-full rounded-lg border border-border bg-search px-3 text-sm text-text placeholder:text-text-secondary outline-none focus:border-link'

/** /upload — publish a video from a file or a URL. */
export function UploadPage() {
  const { user, isDemo } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [categories, setCategories] = useState<Category[]>([])
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([])
  const [step, setStep] = useState<'select' | 'details'>('select')
  const [dragActive, setDragActive] = useState(false)
  const [source, setSource] = useState<'file' | 'url'>('file')
  const [videoFile, setVideoFile] = useState<PickedFile | null>(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [thumbFile, setThumbFile] = useState<PickedFile | null>(null)
  const [thumbUrl, setThumbUrl] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('all')
  const [visibility, setVisibility] = useState<VideoVisibility>('private')
  const [tags, setTags] = useState('')
  const [playlistId, setPlaylistId] = useState('')
  const [madeForKids, setMadeForKids] = useState(false)
  const [duration, setDuration] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    repository
      .listCategories()
      .then((list) => setCategories(list))
      .catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    if (!user) return
    repository
      .listPlaylists(user.id)
      .then((list) => setPlaylists(list))
      .catch(() => setPlaylists([]))
  }, [user])

  const onVideoFile = async (file: File | undefined) => {
    if (!file) return
    if (videoFile) URL.revokeObjectURL(videoFile.previewUrl)
    const previewUrl = URL.createObjectURL(file)
    setVideoFile({ file, previewUrl })
    setError(null)
    setDuration(await readDuration(previewUrl))
    setStep('details')
  }

  const onThumbFile = (file: File | undefined) => {
    if (!file) return
    if (thumbFile) URL.revokeObjectURL(thumbFile.previewUrl)
    setThumbFile({ file, previewUrl: URL.createObjectURL(file) })
  }

  const checkUrlDuration = async () => {
    if (source === 'url' && videoUrl.trim()) {
      setDuration(await readDuration(videoUrl.trim()))
    }
  }

  const resetSelection = () => {
    if (videoFile) URL.revokeObjectURL(videoFile.previewUrl)
    if (thumbFile) URL.revokeObjectURL(thumbFile.previewUrl)
    setVideoFile(null)
    setThumbFile(null)
    setThumbUrl('')
    setVideoUrl('')
    setTitle('')
    setDescription('')
    setTags('')
    setPlaylistId('')
    setDuration(0)
    setStep('select')
  }

  if (!user) {
    return (
      <div className="px-4">
        <EmptyState
          icon={<Upload size={40} strokeWidth={1.5} aria-hidden="true" />}
          title="Sign in to upload a video"
          description="Sign in with your account or use Demo sign in, then come back to this page."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                to="/signin?next=%2Fupload"
                className="text-link border-link hover:bg-link/10 inline-flex h-10 items-center rounded-full border px-5 text-sm font-medium"
              >
                Sign in to upload
              </Link>
              <Link
                to="/signup?next=%2Fupload"
                className="bg-chip hover:bg-chip-hover text-text inline-flex h-10 items-center rounded-full px-5 text-sm font-medium"
              >
                Create account
              </Link>
            </div>
          }
        />
      </div>
    )
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (!title.trim()) {
      setError('Add a title for your video.')
      return
    }
    if (source === 'file' && !videoFile) {
      setError('Pick a video file to upload.')
      return
    }
    if (source === 'url' && !videoUrl.trim()) {
      setError('Paste a video URL.')
      return
    }
    setBusy(true)
    try {
      const channel = await repository.ensureUserChannel(user.id, user.display_name)
      let finalVideoUrl: string
      const isLocalDemoFile = source === 'file' && repository.mode === 'demo'
      if (source === 'file' && videoFile) {
        finalVideoUrl =
          repository.mode === 'demo'
            ? videoFile.previewUrl
            : await repository.uploadToBucket('videos', user.id, videoFile.file)
      } else {
        finalVideoUrl = videoUrl.trim()
      }

      let finalThumb = thumbUrl.trim()
      if (thumbFile) finalThumb = await repository.uploadToBucket('thumbnails', user.id, thumbFile.file)

      const finalDuration = duration || (finalVideoUrl ? await readDuration(finalVideoUrl) : 0)
      const created = await repository.createVideo({
        channelId: channel.id,
        title: title.trim(),
        description: description.trim(),
        thumbnailUrl: finalThumb,
        videoUrl: finalVideoUrl,
        durationSeconds: finalDuration,
        categoryId,
        tags: tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        visibility,
      })

      if (playlistId) {
        try {
          await repository.addToPlaylist(playlistId, created.id)
        } catch {
          // Ignore playlist add failures; the video is still published.
        }
      }

      const publishedMessage = visibility === 'public' ? 'Video published' : `Video saved as ${visibility}`
      showToast(
        isLocalDemoFile
          ? `${publishedMessage}. The local file plays in this tab only.`
          : publishedMessage,
      )
      navigate(`/watch?v=${encodeURIComponent(created.id)}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish your video. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragActive(false)
    const file = event.dataTransfer.files?.[0]
    if (file) void onVideoFile(file)
  }

  if (step === 'select') {
    return (
      <div data-testid="upload-page" className="mx-auto w-full max-w-3xl px-4 py-6 pb-16">
        <h1 className="text-text text-2xl font-bold">Upload videos</h1>
        <p className="text-text-secondary mt-1 text-sm">
          Publish a video to your channel. In demo mode, data stays in this browser.
        </p>

        <div
          data-testid="upload-dropzone"
          onDragOver={(event) => {
            event.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`mt-6 flex min-h-[260px] flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragActive ? 'border-link bg-link/5' : 'border-border bg-chip'
          }`}
        >
          <Upload size={48} className="text-text-secondary" aria-hidden="true" />
          <p className="text-text mt-4 text-base font-medium">Drag and drop video files to upload</p>
          <p className="text-text-secondary mt-1 text-sm">
            Your videos will be private until you publish them.
          </p>
          <button
            type="button"
            data-testid="upload-select-files-button"
            onClick={() => fileInputRef.current?.click()}
            className="bg-text text-bg mt-6 inline-flex h-10 items-center rounded-full px-6 text-sm font-medium hover:opacity-90"
          >
            SELECT FILES
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            data-testid="upload-video-file"
            onChange={(event) => void onVideoFile(event.target.files?.[0])}
            className="sr-only"
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSource('url')
              setStep('details')
            }}
            className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
          >
            Paste a video URL instead
          </button>
        </div>

        {isDemo && (
          <p className="text-text-secondary mt-5 rounded-lg bg-chip px-3 py-2 text-xs leading-5">
            <span className="text-text font-medium">Demo mode limit:</span> a chosen video file
            plays from a temporary link that only lives in this tab. It works while you stay in the
            tab, but stops working after a page reload, so the watch page will ask you to upload it
            again. Paste a video URL instead if you need it to keep working after reload. Thumbnails
            are saved as small compressed images in this browser.
          </p>
        )}
      </div>
    )
  }

  return (
    <div data-testid="upload-page" className="mx-auto w-full max-w-5xl px-4 py-6 pb-16">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-text text-2xl font-bold">Upload videos</h1>
          <p className="text-text-secondary mt-1 text-sm">Add details and choose when to publish.</p>
        </div>
        <button
          type="button"
          onClick={resetSelection}
          className="text-text hover:bg-hover inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
        >
          Select different file
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]" noValidate>
        <div className="min-w-0">
          <div className="bg-chip relative aspect-video overflow-hidden rounded-xl">
            {source === 'file' && videoFile ? (
              <video
                src={videoFile.previewUrl}
                className="h-full w-full object-contain"
                controls
                playsInline
              />
            ) : source === 'url' && videoUrl.trim() ? (
              <video src={videoUrl.trim()} className="h-full w-full object-contain" controls playsInline />
            ) : (
              <div className="flex h-full items-center justify-center">
                <VideoOff size={32} className="text-text-secondary" aria-hidden="true" />
              </div>
            )}
          </div>
          {source === 'file' && videoFile && (
            <p className="text-text-secondary mt-2 text-xs">
              {videoFile.file.name}
              {duration > 0 ? ` · ${duration}s` : ''}
            </p>
          )}
          {source === 'url' && (
            <label className="mt-3 flex flex-col gap-1 text-xs text-text-secondary">
              Video URL
              <input
                type="url"
                value={videoUrl}
                onChange={(event) => setVideoUrl(event.target.value)}
                onBlur={() => void checkUrlDuration()}
                placeholder="https://example.com/video.mp4"
                aria-label="Video URL"
                data-testid="upload-video-url"
                className={inputClass}
              />
            </label>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <label className="flex flex-col gap-1 text-xs text-text-secondary">
            Title
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={120}
              required
              placeholder="Add a title"
              data-testid="upload-title"
              className={inputClass}
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-text-secondary">
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={5}
              maxLength={5000}
              placeholder="Tell viewers about your video"
              data-testid="upload-description"
              className="text-text placeholder:text-text-secondary focus:border-link w-full resize-none rounded-lg border border-border bg-search px-3 py-2 text-sm outline-none"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs text-text-secondary">
              Category
              <select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                data-testid="upload-category"
                className={inputClass}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs text-text-secondary">
              Tags (comma separated)
              <input
                type="text"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="cats, music, tutorial"
                data-testid="upload-tags"
                className={inputClass}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs text-text-secondary">
              Playlist
              <select
                value={playlistId}
                onChange={(event) => setPlaylistId(event.target.value)}
                data-testid="upload-playlist"
                className={inputClass}
              >
                <option value="">None</option>
                {playlists.map((playlist) => (
                  <option key={playlist.id} value={playlist.id}>
                    {playlist.title}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="rounded-lg border border-border p-3">
              <legend className="text-text px-1 text-sm font-medium">Audience</legend>
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
                {[
                  { value: false, label: 'No, it is not made for kids' },
                  { value: true, label: 'Yes, it is made for kids' },
                ].map((option) => (
                  <label key={String(option.value)} className="text-text flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="made-for-kids"
                      checked={madeForKids === option.value}
                      onChange={() => setMadeForKids(option.value)}
                      className="accent-link size-4"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <fieldset className="rounded-lg border border-border p-3">
            <legend className="text-text px-1 text-sm font-medium">Thumbnail</legend>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="bg-chip flex aspect-video w-full max-w-[200px] items-center justify-center overflow-hidden rounded-lg">
                {thumbFile ? (
                  <img src={thumbFile.previewUrl} alt="Thumbnail preview" className="h-full w-full object-cover" />
                ) : thumbUrl.trim() ? (
                  <img src={thumbUrl.trim()} alt="Thumbnail preview" className="h-full w-full object-cover" />
                ) : (
                  <VideoOff size={24} className="text-text-secondary" aria-hidden="true" />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <input
                  type="file"
                  accept="image/*"
                  data-testid="upload-thumbnail-file"
                  onChange={(event) => onThumbFile(event.target.files?.[0])}
                  className="text-text-secondary file:bg-chip file:text-text text-sm file:mr-3 file:rounded-full file:border-0 file:px-4 file:py-2 file:text-sm file:font-medium"
                />
                <input
                  type="url"
                  value={thumbUrl}
                  onChange={(event) => setThumbUrl(event.target.value)}
                  placeholder="Or paste an image URL"
                  aria-label="Thumbnail image URL"
                  data-testid="upload-thumbnail-url"
                  className={inputClass}
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="rounded-lg border border-border p-3">
            <legend className="text-text px-1 text-sm font-medium">Visibility</legend>
            <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
              {(['private', 'unlisted', 'public'] as const).map((value) => (
                <label key={value} className="text-text flex cursor-pointer items-center gap-2 text-sm capitalize">
                  <input
                    type="radio"
                    name="visibility"
                    value={value}
                    checked={visibility === value}
                    onChange={() => setVisibility(value)}
                    data-testid={`upload-visibility-${value}`}
                    className="accent-link size-4"
                  />
                  {value}
                </label>
              ))}
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="text-accent text-sm">
              {error}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={resetSelection}
              className="text-text hover:bg-hover h-10 rounded-full px-5 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!title.trim()) {
                  setError('Add a title for your video.')
                  return
                }
                setError(null)
              }}
              className="bg-chip hover:bg-chip-hover text-text h-10 rounded-full px-5 text-sm font-medium"
            >
              Next
            </button>
            <button
              type="submit"
              disabled={busy}
              data-testid="upload-publish-button"
              className="bg-link text-bg h-10 rounded-full px-5 text-sm font-medium hover:opacity-90 disabled:opacity-60"
            >
              {busy ? 'Uploading…' : 'Upload'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}