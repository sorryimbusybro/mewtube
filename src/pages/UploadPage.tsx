import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Upload, VideoOff } from 'lucide-react'
import type { Category, VideoVisibility } from '@/types'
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
  const [source, setSource] = useState<'file' | 'url'>('file')
  const [videoFile, setVideoFile] = useState<PickedFile | null>(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [thumbFile, setThumbFile] = useState<PickedFile | null>(null)
  const [thumbUrl, setThumbUrl] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('all')
  const [visibility, setVisibility] = useState<VideoVisibility>('public')
  const [tags, setTags] = useState('')
  const [duration, setDuration] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    repository
      .listCategories()
      .then((list) => setCategories(list))
      .catch(() => setCategories([]))
  }, [])

  const onVideoFile = async (file: File | undefined) => {
    if (!file) return
    if (videoFile) URL.revokeObjectURL(videoFile.previewUrl)
    const previewUrl = URL.createObjectURL(file)
    setVideoFile({ file, previewUrl })
    setError(null)
    setDuration(await readDuration(previewUrl))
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

  return (
    <div data-testid="upload-page" className="mx-auto w-full max-w-3xl px-4 py-6 pb-16">
      <h1 className="text-text text-2xl font-bold">Create a video</h1>
      <p className="text-text-secondary mt-1 text-sm">
        Publish a video to your channel. In demo mode, data stays in this browser.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5" noValidate>
        {/* Video source */}
        <fieldset className="border-border rounded-xl border p-4">
          <legend className="text-text px-1 text-sm font-medium">Video</legend>
          <div className="mb-3 flex gap-2">
            {(['file', 'url'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                data-testid={`upload-source-${mode}`}
                onClick={() => setSource(mode)}
                className={`h-9 rounded-full px-4 text-sm font-medium ${
                  source === mode ? 'bg-text text-bg' : 'bg-chip hover:bg-chip-hover text-text'
                }`}
              >
                {mode === 'file' ? 'Upload file' : 'Paste URL'}
              </button>
            ))}
          </div>

          {source === 'file' ? (
            <div className="flex flex-col gap-2">
              <input
                type="file"
                accept="video/*"
                data-testid="upload-video-file"
                onChange={(event) => void onVideoFile(event.target.files?.[0])}
                className="text-text-secondary file:bg-chip file:text-text text-sm file:mr-3 file:rounded-full file:border-0 file:px-4 file:py-2 file:text-sm file:font-medium"
              />
              {videoFile && (
                <p className="text-text-secondary text-xs">
                  {videoFile.file.name} · {Math.max(1, Math.round(videoFile.file.size / 1024))} KB
                  {duration > 0 ? ` · ${duration}s` : ''}
                </p>
              )}
            </div>
          ) : (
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
          )}

          {isDemo && (
            <p className="text-text-secondary mt-3 rounded-lg bg-chip px-3 py-2 text-xs leading-5">
              <span className="text-text font-medium">Demo mode limit:</span> a chosen video file
              plays from a temporary link that only lives in this tab. It works while you stay in the
              tab, but stops working after a page reload, so watch page will ask you to upload it
              again. Paste a video URL instead if you need it to keep working after reload.
              Thumbnails are saved as small compressed images in this browser.
            </p>
          )}
        </fieldset>

        {/* Details */}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs text-text-secondary sm:col-span-2">
            Title
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={120}
              required
              placeholder="A clear, descriptive title"
              data-testid="upload-title"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-text-secondary sm:col-span-2">
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              maxLength={5000}
              placeholder="Tell viewers about your video"
              data-testid="upload-description"
              className="text-text placeholder:text-text-secondary focus:border-link w-full resize-none rounded-lg border border-border bg-search px-3 py-2 text-sm outline-none"
            />
          </label>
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

        {/* Thumbnail */}
        <fieldset className="border-border rounded-xl border p-4">
          <legend className="text-text px-1 text-sm font-medium">Thumbnail (optional)</legend>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="bg-chip flex aspect-video w-full max-w-[240px] items-center justify-center overflow-hidden rounded-lg">
              {thumbFile ? (
                <img src={thumbFile.previewUrl} alt="Thumbnail preview" className="h-full w-full object-cover" />
              ) : thumbUrl.trim() ? (
                <img src={thumbUrl.trim()} alt="Thumbnail preview" className="h-full w-full object-cover" />
              ) : (
                <VideoOff size={28} className="text-text-secondary" aria-hidden="true" />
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
              <p className="text-text-secondary text-xs">Leave empty to use a generated placeholder image.</p>
            </div>
          </div>
        </fieldset>

        {/* Visibility */}
        <fieldset className="border-border rounded-xl border p-4">
          <legend className="text-text px-1 text-sm font-medium">Visibility</legend>
          <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
            {(['public', 'unlisted', 'private'] as const).map((value) => (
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
                <span className="text-text-secondary text-xs">
                  {value === 'public' ? '— shows in feeds and search' : value === 'unlisted' ? '— link only' : '— only you'}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="text-accent text-sm">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-text hover:bg-hover h-10 rounded-full px-5 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            data-testid="upload-publish-button"
            className="bg-link text-bg h-10 rounded-full px-5 text-sm font-medium hover:opacity-90 disabled:opacity-60"
          >
            {busy ? 'Publishing…' : 'Publish'}
          </button>
        </div>
      </form>
    </div>
  )
}
