import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ListFilter, ThumbsDown, ThumbsUp } from 'lucide-react'
import type { Comment } from '@/types'
import { repository } from '@/lib/data'
import { formatCompactNumber, timeAgo } from '@/lib/format'
import { Avatar } from '@/components/ui/Avatar'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'

interface CommentsSectionProps {
  videoId: string
  /** Comment count from the video row; the header shows the larger of this and the loaded list. */
  commentsCount: number
}

/**
 * Comments block on the watch page. It already reads and writes through the
 * repository (demo + Supabase). Threading, editing and likes are piece 3.
 */
export function CommentsSection({ videoId, commentsCount }: CommentsSectionProps) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadComments = useCallback(async () => {
    try {
      const list = await repository.listComments(videoId)
      setComments(list)
    } catch {
      setComments([])
    } finally {
      setLoading(false)
    }
  }, [videoId])

  useEffect(() => {
    setLoading(true)
    setComments([])
    setDraft('')
    setFocused(false)
    void loadComments()
  }, [loadComments])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const content = draft.trim()
    if (!user) {
      showToast('Sign in to add a comment')
      return
    }
    if (!content) return
    setSubmitting(true)
    try {
      const created = await repository.addComment({
        videoId,
        userId: user.id,
        authorName: user.display_name,
        authorAvatarUrl: user.avatar_url,
        content,
      })
      setComments((current) => [created, ...current])
      setDraft('')
      setFocused(false)
      showToast('Comment added')
    } catch {
      showToast('Could not add your comment')
    } finally {
      setSubmitting(false)
    }
  }

  const totalCount = Math.max(commentsCount, comments.length)

  return (
    <section aria-label="Comments" data-testid="comments-section" className="mt-6">
      <div className="flex items-center gap-6">
        <h2 className="text-text text-xl font-bold">
          {formatCompactNumber(totalCount)} Comments
        </h2>
        <button
          type="button"
          className="text-text hover:bg-hover inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium"
          onClick={() => showToast('Comment sorting arrives in piece 3')}
        >
          <ListFilter size={20} aria-hidden="true" />
          Sort by
        </button>
      </div>

      {/* Add a comment */}
      <div className="mt-5 flex items-start gap-3">
        <Avatar
          src={user?.avatar_url ?? ''}
          name={user?.display_name ?? 'Guest'}
          size={40}
          className="mt-0.5"
        />
        {user ? (
          <form onSubmit={handleSubmit} className="min-w-0 flex-1">
            {!focused && !draft ? (
              <button
                type="button"
                onClick={() => setFocused(true)}
                data-testid="add-comment-trigger"
                className="text-text-secondary hover:text-text w-full border-b border-divider pb-2 text-left text-sm"
              >
                Add a comment…
              </button>
            ) : (
              <>
                <textarea
                  autoFocus
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  rows={2}
                  maxLength={2000}
                  placeholder="Add a comment…"
                  aria-label="Add a comment"
                  data-testid="add-comment-input"
                  className="text-text placeholder:text-text-secondary w-full resize-none border-b border-divider bg-transparent pb-2 text-sm leading-5 outline-none focus:border-text"
                />
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFocused(false)
                      setDraft('')
                    }}
                    className="text-text hover:bg-hover h-9 rounded-full px-4 text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!draft.trim() || submitting}
                    data-testid="add-comment-submit"
                    className="bg-link h-9 rounded-full px-4 text-sm font-medium text-white disabled:opacity-50"
                  >
                    {submitting ? 'Posting…' : 'Comment'}
                  </button>
                </div>
              </>
            )}
          </form>
        ) : (
          <button
            type="button"
            onClick={() => showToast('Sign in to add a comment')}
            data-testid="add-comment-trigger"
            className="text-text-secondary hover:text-text min-w-0 flex-1 border-b border-divider pb-2 text-left text-sm"
          >
            Sign in to add a comment…
          </button>
        )}
      </div>

      {/* Comment list */}
      <div className="mt-6 flex flex-col gap-5">
        {loading ? (
          Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="flex gap-3" aria-hidden="true">
              <div className="skeleton size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-3.5 w-40 rounded" />
                <div className="skeleton h-3.5 w-11/12 rounded" />
                <div className="skeleton h-3.5 w-2/3 rounded" />
              </div>
            </div>
          ))
        ) : comments.length === 0 ? (
          <p className="text-text-secondary text-sm">
            No comments yet. Be the first to share what you think!
          </p>
        ) : (
          comments.map((comment) => (
            <article key={comment.id} data-testid="comment" className="flex gap-3">
              <Avatar src={comment.author_avatar_url} name={comment.author_name} size={40} />
              <div className="min-w-0 flex-1">
                <p className="text-text flex flex-wrap items-center gap-x-2 text-[13px]">
                  <span className="font-medium">{comment.author_name}</span>
                  <span className="text-text-secondary text-xs">{timeAgo(comment.created_at)}</span>
                </p>
                <p className="text-text mt-0.5 text-sm leading-5 break-words whitespace-pre-line">
                  {comment.content}
                </p>
                <div className="text-text-secondary mt-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Like this comment"
                    onClick={() => showToast('Comment likes arrive in piece 3')}
                    className="-ml-2 inline-flex size-8 items-center justify-center rounded-full hover:bg-hover"
                  >
                    <ThumbsUp size={16} aria-hidden="true" />
                  </button>
                  <span className="text-xs tabular-nums">{formatCompactNumber(comment.likes_count)}</span>
                  <button
                    type="button"
                    aria-label="Dislike this comment"
                    className="ml-1 inline-flex size-8 items-center justify-center rounded-full hover:bg-hover"
                    onClick={() => showToast('Comment dislikes arrive in piece 3')}
                  >
                    <ThumbsDown size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="text-text hover:bg-hover ml-1 h-8 rounded-full px-3 text-xs font-medium"
                    onClick={() => showToast('Replies arrive in piece 3')}
                  >
                    Reply
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  )
}
