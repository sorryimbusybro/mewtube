import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, ChevronDown, ChevronUp, ListFilter, MoreVertical, ThumbsDown, ThumbsUp } from 'lucide-react'
import type { Comment } from '@/types'
import { repository } from '@/lib/data'
import type { CommentSort } from '@/lib/data/repository'
import { appUrl } from '@/lib/url'
import { formatCompactNumber, timeAgo } from '@/lib/format'
import { Avatar } from '@/components/ui/Avatar'
import { useAuth } from '@/features/auth/auth-context'
import { useToast } from '@/features/toast/toast-context'
import { useClickOutside } from '@/hooks/useClickOutside'

interface CommentsSectionProps {
  videoId: string
  /** Comment count from the video row; the header shows the larger of this and the loaded list. */
  commentsCount: number
}

function commentHandle(comment: Comment): string {
  const name = comment.author_name.trim()
  if (name.startsWith('@')) return name
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '')
    .replace(/^_+|_+$/g, '')
  return slug ? `@${slug}` : '@viewer'
}

/**
 * Comments block on the watch page: sort chip (Top / Newest), add comment,
 * one level of expandable replies, comment likes, reply composer and a
 * three-dot comment menu. Reads and writes through the repository.
 */
export function CommentsSection({ videoId, commentsCount }: CommentsSectionProps) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sort, setSort] = useState<CommentSort>('top')
  const [sortOpen, setSortOpen] = useState(false)
  const [likedIds, setLikedIds] = useState<string[]>([])
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [replyDraft, setReplyDraft] = useState('')
  const [replySubmitting, setReplySubmitting] = useState(false)
  const [addedCount, setAddedCount] = useState(0)
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({})
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const sortRef = useRef<HTMLDivElement>(null)
  const closeSort = useCallback(() => setSortOpen(false), [])
  useClickOutside(sortRef, closeSort, sortOpen)

  // Close comment menus on outside click or Escape.
  useEffect(() => {
    if (!menuFor) return
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('[data-comment-menu-root]')) return
      setMenuFor(null)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuFor(null)
    }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuFor])

  const loadComments = useCallback(async (activeSort: CommentSort) => {
    try {
      const list = await repository.listComments(videoId, activeSort)
      setComments(list)
      return list
    } catch {
      setComments([])
      return []
    } finally {
      setLoading(false)
    }
  }, [videoId])

  useEffect(() => {
    setLoading(true)
    setComments([])
    setDraft('')
    setFocused(false)
    setAddedCount(0)
    setReplyingTo(null)
    setExpandedReplies({})
    setMenuFor(null)
    void loadComments(sort).then((list) => {
      if (!user) return
      repository
        .getLikedCommentIds(user.id, list.map((c) => c.id))
        .then((ids) => setLikedIds(ids))
        .catch(() => {})
    })
  }, [loadComments, sort, user])

  const handleSort = (next: CommentSort) => {
    setSortOpen(false)
    if (next !== sort) setSort(next)
  }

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
      setAddedCount((count) => count + 1)
      setDraft('')
      setFocused(false)
      showToast('Comment added')
    } catch {
      showToast('Could not add your comment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReply = async (event: FormEvent, parentId: string) => {
    event.preventDefault()
    const content = replyDraft.trim()
    if (!user) {
      showToast('Sign in to reply')
      return
    }
    if (!content) return
    setReplySubmitting(true)
    try {
      const created = await repository.addComment({
        videoId,
        userId: user.id,
        authorName: user.display_name,
        authorAvatarUrl: user.avatar_url,
        content,
        parentId,
      })
      setComments((current) => [...current, created])
      setAddedCount((count) => count + 1)
      setExpandedReplies((map) => ({ ...map, [parentId]: true }))
      setReplyDraft('')
      setReplyingTo(null)
      showToast('Reply added')
    } catch {
      showToast('Could not add your reply')
    } finally {
      setReplySubmitting(false)
    }
  }

  const handleLike = async (comment: Comment) => {
    if (!user) {
      showToast('Sign in to like comments')
      return
    }
    const wasLiked = likedIds.includes(comment.id)
    setLikedIds((ids) => (wasLiked ? ids.filter((id) => id !== comment.id) : [...ids, comment.id]))
    setComments((list) =>
      list.map((c) =>
        c.id === comment.id
          ? { ...c, likes_count: Math.max(0, c.likes_count + (wasLiked ? -1 : 1)) }
          : c,
      ),
    )
    try {
      await repository.toggleCommentLike(user.id, comment.id)
    } catch {
      setLikedIds((ids) => (wasLiked ? [...ids, comment.id] : ids.filter((id) => id !== comment.id)))
      setComments((list) =>
        list.map((c) =>
          c.id === comment.id
            ? { ...c, likes_count: Math.max(0, c.likes_count + (wasLiked ? 1 : -1)) }
            : c,
        ),
      )
      showToast('Could not save your like')
    }
  }

  const copyCommentLink = async () => {
    setMenuFor(null)
    try {
      await navigator.clipboard.writeText(appUrl(`/watch?v=${encodeURIComponent(videoId)}#comments`))
      showToast('Link copied to clipboard')
    } catch {
      showToast('Copy the link from the address bar')
    }
  }

  const topLevel = comments.filter((c) => !c.parent_id)
  const repliesFor = (parentId: string) =>
    comments
      .filter((c) => c.parent_id === parentId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  const totalCount = Math.max(commentsCount + addedCount, comments.length)

  const CommentRow = ({
    comment,
    isReply = false,
    repliesCount = 0,
    repliesOpen = false,
    onToggleReplies,
  }: {
    comment: Comment
    isReply?: boolean
    repliesCount?: number
    repliesOpen?: boolean
    onToggleReplies?: () => void
  }) => {
    const liked = likedIds.includes(comment.id)
    return (
      <article
        data-testid={isReply ? 'comment-reply' : 'comment'}
        data-comment-id={comment.id}
        className={`flex gap-3 ${isReply ? 'mt-3' : ''}`}
      >
        <Avatar src={comment.author_avatar_url} name={comment.author_name} size={isReply ? 24 : 40} />
        <div className="min-w-0 flex-1">
          <p className="text-text flex flex-wrap items-center gap-x-2 text-[13px]">
            <span className="font-medium">{commentHandle(comment)}</span>
            <span className="text-text-secondary text-xs">{timeAgo(comment.created_at)}</span>
          </p>
          <p className="text-text mt-0.5 text-sm leading-5 break-words whitespace-pre-line">
            {comment.content}
          </p>
          <div className="text-text-secondary relative mt-1.5 flex items-center gap-1">
            <button
              type="button"
              aria-label={liked ? 'Remove like from this comment' : 'Like this comment'}
              aria-pressed={liked}
              data-testid="comment-like-button"
              onClick={() => void handleLike(comment)}
              className="hover:bg-hover -ml-2 inline-flex size-8 items-center justify-center rounded-full"
            >
              <ThumbsUp size={16} aria-hidden="true" className={liked ? 'fill-current text-text' : ''} />
            </button>
            <span data-testid="comment-like-count" className="text-xs tabular-nums">
              {formatCompactNumber(comment.likes_count)}
            </span>
            <button
              type="button"
              aria-label="Dislike this comment"
              data-testid="comment-dislike-button"
              className="hover:bg-hover ml-1 inline-flex size-8 items-center justify-center rounded-full"
              onClick={() => showToast('Comment dislikes are not available yet')}
            >
              <ThumbsDown size={16} aria-hidden="true" />
            </button>
            {!isReply && (
              <button
                type="button"
                data-testid="comment-reply-button"
                className="text-text hover:bg-hover ml-1 h-8 rounded-full px-3 text-xs font-medium"
                onClick={() => {
                  if (!user) {
                    showToast('Sign in to reply')
                    return
                  }
                  setReplyingTo(replyingTo === comment.id ? null : comment.id)
                  setReplyDraft('')
                }}
              >
                Reply
              </button>
            )}
            <div data-comment-menu-root className="relative ml-auto">
              <button
                type="button"
                aria-label="Comment actions"
                aria-haspopup="menu"
                aria-expanded={menuFor === comment.id}
                data-testid="comment-menu-button"
                onClick={() => setMenuFor((current) => (current === comment.id ? null : comment.id))}
                className="text-text-secondary hover:text-text hover:bg-hover inline-flex size-8 items-center justify-center rounded-full"
              >
                <MoreVertical size={18} aria-hidden="true" />
              </button>
              {menuFor === comment.id && (
                <div
                  role="menu"
                  data-testid="comment-menu"
                  className="bg-menu shadow-menu border-divider animate-pop-in absolute top-8 right-0 z-50 w-44 rounded-xl border py-1.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="comment-copy-link"
                    onClick={() => void copyCommentLink()}
                    className="text-text hover:bg-menu-hover flex h-10 w-full items-center px-4 text-left text-sm"
                  >
                    Copy link
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="comment-report"
                    onClick={() => {
                      setMenuFor(null)
                      showToast('Report sent. Thanks for letting us know.')
                    }}
                    className="text-text hover:bg-menu-hover flex h-10 w-full items-center px-4 text-left text-sm"
                  >
                    Report
                  </button>
                </div>
              )}
            </div>
          </div>

          {!isReply && repliesCount > 0 && onToggleReplies && (
            <button
              type="button"
              data-testid="comment-replies-toggle"
              aria-expanded={repliesOpen}
              onClick={onToggleReplies}
              className="text-link hover:bg-link/10 mt-1 -ml-2 inline-flex h-8 items-center gap-1 rounded-full px-2 text-xs font-medium"
            >
              {repliesOpen ? (
                <ChevronUp size={16} aria-hidden="true" />
              ) : (
                <ChevronDown size={16} aria-hidden="true" />
              )}
              {repliesOpen
                ? 'Hide replies'
                : `${repliesCount} ${repliesCount === 1 ? 'reply' : 'replies'}`}
            </button>
          )}

          {!isReply && replyingTo === comment.id && (
            <form onSubmit={(event) => void handleReply(event, comment.id)} className="mt-2">
              <textarea
                autoFocus
                value={replyDraft}
                onChange={(event) => setReplyDraft(event.target.value)}
                rows={2}
                maxLength={2000}
                placeholder={`Reply to ${commentHandle(comment)}…`}
                aria-label="Add a reply"
                data-testid="comment-reply-input"
                className="text-text placeholder:text-text-secondary border-divider focus:border-text w-full resize-none border-b bg-transparent pb-2 text-sm leading-5 outline-none"
              />
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setReplyingTo(null)
                    setReplyDraft('')
                  }}
                  data-testid="comment-reply-cancel"
                  className="text-text hover:bg-hover h-8 rounded-full px-3 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!replyDraft.trim() || replySubmitting}
                  data-testid="comment-reply-submit"
                  className="text-link hover:bg-link/10 h-8 rounded-full px-3 text-sm font-medium disabled:opacity-50"
                >
                  {replySubmitting ? 'Posting…' : 'Reply'}
                </button>
              </div>
            </form>
          )}
        </div>
      </article>
    )
  }

  return (
    <section id="comments" aria-label="Comments" data-testid="comments-section" className="mt-6">
      <div className="flex flex-wrap items-center gap-3 sm:gap-6">
        <h2 className="text-text text-xl font-bold">{formatCompactNumber(totalCount)} Comments</h2>
        <div ref={sortRef} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={sortOpen}
            aria-label={`Sort comments by ${sort === 'top' ? 'Top' : 'Newest'}`}
            data-testid="comment-sort-button"
            className="bg-chip hover:bg-chip-hover text-text inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm font-medium"
            onClick={() => setSortOpen((value) => !value)}
          >
            <ListFilter size={18} aria-hidden="true" />
            {sort === 'top' ? 'Top' : 'Newest'}
          </button>
          {sortOpen && (
            <div
              role="menu"
              aria-label="Sort comments"
              data-testid="comment-sort-menu"
              className="bg-menu shadow-menu animate-pop-in border-divider absolute top-10 left-0 z-50 w-52 rounded-xl border py-1.5"
            >
              {(['top', 'newest'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  role="menuitemradio"
                  aria-checked={sort === option}
                  data-testid={`comment-sort-${option}`}
                  onClick={() => handleSort(option)}
                  className={`text-text hover:bg-menu-hover flex h-10 w-full items-center justify-between px-4 text-left text-sm ${
                    sort === option ? 'bg-menu-hover font-medium' : ''
                  }`}
                >
                  {option === 'top' ? 'Top comments' : 'Newest first'}
                  {sort === option && <Check size={16} aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
        </div>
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
                className="text-text-secondary hover:text-text border-divider w-full border-b pb-2 text-left text-sm"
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
                  className="text-text placeholder:text-text-secondary border-divider focus:border-text w-full resize-none border-b bg-transparent pb-2 text-sm leading-5 outline-none"
                />
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFocused(false)
                      setDraft('')
                    }}
                    data-testid="add-comment-cancel"
                    className="text-text hover:bg-hover h-9 rounded-full px-4 text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!draft.trim() || submitting}
                    data-testid="add-comment-submit"
                    className="text-link hover:bg-link/10 h-9 rounded-full px-4 text-sm font-medium disabled:opacity-50"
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
            className="text-text-secondary hover:text-text border-divider min-w-0 flex-1 border-b pb-2 text-left text-sm"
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
        ) : topLevel.length === 0 ? (
          <p className="text-text-secondary text-sm">
            No comments yet. Be the first to share what you think!
          </p>
        ) : (
          topLevel.map((comment) => {
            const replies = repliesFor(comment.id)
            const repliesOpen = Boolean(expandedReplies[comment.id])
            return (
              <div key={comment.id}>
                <CommentRow
                  comment={comment}
                  repliesCount={replies.length}
                  repliesOpen={repliesOpen}
                  onToggleReplies={() =>
                    setExpandedReplies((map) => ({ ...map, [comment.id]: !repliesOpen }))
                  }
                />
                {repliesOpen && replies.length > 0 && (
                  <div className="mt-1 ml-7 sm:ml-12">
                    {replies.map((reply) => (
                      <CommentRow key={reply.id} comment={reply} isReply />
                    ))}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}
