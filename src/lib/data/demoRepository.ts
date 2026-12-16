import type {
  AppMode,
  Category,
  Channel,
  Comment,
  CreateCommentInput,
  CreateVideoInput,
  ReactionValue,
  Video,
  VideoQuery,
  VideoWithChannel,
  WatchHistoryItem,
} from '@/types'
import { DEMO_CATEGORIES, DEMO_CHANNELS, DEMO_COMMENTS, DEMO_VIDEOS } from '@/data/demo'
import { readStore, writeStore } from './localStore'
import type { AppRepository } from './repository'

/**
 * DemoRepository: bundled catalog + localStorage for everything the user creates.
 *
 * Storage keys (all prefixed with `mewtube:` by localStore):
 *   demo:session              AuthUser | null
 *   demo:reactions:<userId>   Record<videoId, 1 | -1>
 *   demo:videoDeltas          Record<videoId, { likes: number; dislikes: number }>
 *   demo:comments:<videoId>   Comment[]            (user-added comments)
 *   demo:subscriptions:<id>   string[]             (channel ids)
 *   demo:watchLater:<userId>  string[]             (video ids, newest first)
 *   demo:history:<userId>     WatchHistoryEntry[]  (newest first)
 *   demo:videos               Video[]              (user-uploaded videos)
 */

const LATENCY_MS = 180

function wait(ms = LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function normalize(text: string): string {
  return text.toLowerCase().trim()
}

export class DemoRepository implements AppRepository {
  readonly mode: AppMode = 'demo'

  /* --------------------------------- helpers --------------------------------- */

  private allVideos(): VideoWithChannel[] {
    const uploaded = readStore<Video[]>('demo:videos', [])
    const deltas = readStore<Record<string, { likes: number; dislikes: number }>>('demo:videoDeltas', {})
    return [...uploaded, ...DEMO_VIDEOS].map((video) => {
      const channel = DEMO_CHANNELS.find((c) => c.id === video.channel_id) ?? {
        id: video.channel_id,
        handle: '@you',
        name: 'Your channel',
        avatar_url: `https://picsum.photos/seed/mewtube-avatar-${video.channel_id}/128/128`,
        banner_url: null,
        description: null,
        subscribers_count: 0,
        is_verified: false,
        created_at: video.created_at,
      }
      const delta = deltas[video.id]
      const extraComments = readStore<Comment[]>(`demo:comments:${video.id}`, []).length
      return {
        ...video,
        likes_count: Math.max(0, video.likes_count + (delta?.likes ?? 0)),
        dislikes_count: Math.max(0, video.dislikes_count + (delta?.dislikes ?? 0)),
        comments_count: video.comments_count + extraComments,
        channel: 'channel' in video && video.channel ? (video.channel as Channel) : channel,
      }
    })
  }

  private findVideo(id: string): VideoWithChannel | undefined {
    return this.allVideos().find((v) => v.id === id)
  }

  /* --------------------------------- catalog --------------------------------- */

  async listCategories(): Promise<Category[]> {
    await wait(60)
    return [...DEMO_CATEGORIES].sort((a, b) => a.sort_order - b.sort_order)
  }

  async listVideos(query: VideoQuery = {}): Promise<VideoWithChannel[]> {
    await wait()
    const { categoryId, channelId, query: text, sort = 'relevance', limit, offset = 0, excludeVideoId } = query
    let items = this.allVideos()

    if (categoryId && categoryId !== 'all') {
      items = items.filter((v) => v.category_id === categoryId)
    }
    if (channelId) {
      items = items.filter((v) => v.channel_id === channelId)
    }
    if (excludeVideoId) {
      items = items.filter((v) => v.id !== excludeVideoId)
    }
    if (text && text.trim()) {
      const terms = normalize(text).split(/\s+/).filter(Boolean)
      items = items.filter((v) => {
        const haystack = normalize(
          `${v.title} ${v.description} ${v.tags.join(' ')} ${v.channel.name} ${v.category_id}`,
        )
        return terms.every((term) => haystack.includes(term))
      })
    }

    if (sort === 'views') {
      items = [...items].sort((a, b) => b.views_count - a.views_count)
    } else if (sort === 'newest' || sort === 'relevance') {
      items = [...items].sort(
        (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime(),
      )
    }

    return items.slice(offset, limit === undefined ? undefined : offset + limit)
  }

  async getVideo(id: string): Promise<VideoWithChannel | null> {
    await wait(120)
    return this.findVideo(id) ?? null
  }

  async getVideosByIds(ids: string[]): Promise<VideoWithChannel[]> {
    await wait(80)
    const map = new Map(this.allVideos().map((v) => [v.id, v]))
    return ids.map((id) => map.get(id)).filter((v): v is VideoWithChannel => Boolean(v))
  }

  async getRecommendedVideos(videoId: string, limit = 12): Promise<VideoWithChannel[]> {
    await wait()
    const current = this.findVideo(videoId)
    const others = this.allVideos().filter((v) => v.id !== videoId)
    const sameCategory = others
      .filter((v) => current && v.category_id === current.category_id)
      .sort((a, b) => b.views_count - a.views_count)
    const rest = others
      .filter((v) => !current || v.category_id !== current.category_id)
      .sort((a, b) => b.views_count - a.views_count)
    return [...sameCategory, ...rest].slice(0, limit)
  }

  async getChannel(channelId: string): Promise<Channel | null> {
    await wait(60)
    return DEMO_CHANNELS.find((c) => c.id === channelId) ?? null
  }

  /* --------------------------------- comments --------------------------------- */

  async listComments(videoId: string): Promise<Comment[]> {
    await wait(100)
    const seeded = DEMO_COMMENTS.filter((c) => c.video_id === videoId)
    const added = readStore<Comment[]>(`demo:comments:${videoId}`, [])
    return [...added, ...seeded].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
  }

  async addComment(input: CreateCommentInput): Promise<Comment> {
    await wait(80)
    const comment: Comment = {
      id: `cmt-local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      video_id: input.videoId,
      author_id: input.userId,
      author_name: input.authorName,
      author_avatar_url: input.authorAvatarUrl,
      content: input.content.trim(),
      likes_count: 0,
      parent_id: input.parentId ?? null,
      created_at: new Date().toISOString(),
    }
    const key = `demo:comments:${input.videoId}`
    writeStore(key, [comment, ...readStore<Comment[]>(key, [])])
    return comment
  }

  /* --------------------------------- reactions --------------------------------- */

  async getUserReaction(userId: string, videoId: string): Promise<ReactionValue | null> {
    await wait(40)
    const reactions = readStore<Record<string, ReactionValue>>(`demo:reactions:${userId}`, {})
    return reactions[videoId] ?? null
  }

  async setVideoReaction(userId: string, videoId: string, value: ReactionValue | null): Promise<void> {
    await wait(40)
    const key = `demo:reactions:${userId}`
    const reactions = readStore<Record<string, ReactionValue>>(key, {})
    const previous = reactions[videoId] ?? null
    if (previous === value) return
    if (value === null) delete reactions[videoId]
    else reactions[videoId] = value
    writeStore(key, reactions)

    const deltaKey = 'demo:videoDeltas'
    const deltas = readStore<Record<string, { likes: number; dislikes: number }>>(deltaKey, {})
    const current = deltas[videoId] ?? { likes: 0, dislikes: 0 }
    const next = { ...current }
    if (previous === 1) next.likes -= 1
    if (previous === -1) next.dislikes -= 1
    if (value === 1) next.likes += 1
    if (value === -1) next.dislikes += 1
    deltas[videoId] = next
    writeStore(deltaKey, deltas)
  }

  /* ------------------------------- subscriptions ------------------------------- */

  async getSubscribedChannelIds(userId: string): Promise<string[]> {
    await wait(60)
    return readStore<string[]>(`demo:subscriptions:${userId}`, [])
  }

  async setSubscription(userId: string, channelId: string, subscribed: boolean): Promise<void> {
    await wait(60)
    const key = `demo:subscriptions:${userId}`
    const current = readStore<string[]>(key, [])
    const next = subscribed
      ? current.includes(channelId)
        ? current
        : [...current, channelId]
      : current.filter((id) => id !== channelId)
    writeStore(key, next)
  }

  /* --------------------------- watch later / liked / history --------------------------- */

  async listWatchLater(userId: string): Promise<VideoWithChannel[]> {
    await wait(80)
    const ids = readStore<string[]>(`demo:watchLater:${userId}`, [])
    return this.getVideosByIds(ids)
  }

  async toggleWatchLater(userId: string, videoId: string): Promise<boolean> {
    await wait(60)
    const key = `demo:watchLater:${userId}`
    const current = readStore<string[]>(key, [])
    const exists = current.includes(videoId)
    const next = exists ? current.filter((id) => id !== videoId) : [videoId, ...current]
    writeStore(key, next)
    return !exists
  }

  async listLikedVideos(userId: string): Promise<VideoWithChannel[]> {
    await wait(80)
    const reactions = readStore<Record<string, ReactionValue>>(`demo:reactions:${userId}`, {})
    const ids = Object.entries(reactions)
      .filter(([, value]) => value === 1)
      .map(([id]) => id)
    return this.getVideosByIds(ids)
  }

  async listWatchHistory(userId: string, limit = 100): Promise<WatchHistoryItem[]> {
    await wait(80)
    const entries = readStore<WatchHistoryItem[]>(`demo:history:${userId}`, [])
    const map = new Map(this.allVideos().map((v) => [v.id, v]))
    return entries
      .map((entry) => ({ ...entry, video: map.get(entry.video_id) ?? entry.video }))
      .filter((entry) => Boolean(entry.video))
      .slice(0, limit)
  }

  async recordWatchHistory(userId: string, videoId: string, progressSeconds: number): Promise<void> {
    const key = `demo:history:${userId}`
    const entries = readStore<WatchHistoryItem[]>(key, [])
    const video = this.findVideo(videoId)
    if (!video) return
    const filtered = entries.filter((e) => e.video_id !== videoId)
    const next: WatchHistoryItem = {
      id: `hist-${videoId}`,
      user_id: userId,
      video_id: videoId,
      progress_seconds: Math.max(0, Math.floor(progressSeconds)),
      watched_at: new Date().toISOString(),
      video,
    }
    writeStore(key, [next, ...filtered].slice(0, 100))
  }

  /* --------------------------------- upload --------------------------------- */

  async createVideo(input: CreateVideoInput): Promise<Video> {
    await wait(80)
    const now = new Date().toISOString()
    const video: Video = {
      id: `mq-${Date.now().toString(36)}`,
      channel_id: input.channelId,
      title: input.title,
      description: input.description,
      thumbnail_url: input.thumbnailUrl || `https://picsum.photos/seed/mewtube-${Date.now()}/640/360`,
      video_url: input.videoUrl,
      duration_seconds: input.durationSeconds,
      category_id: input.categoryId,
      tags: input.tags,
      views_count: 0,
      likes_count: 0,
      dislikes_count: 0,
      comments_count: 0,
      published_at: now,
      created_at: now,
    }
    const existing = readStore<Video[]>('demo:videos', [])
    writeStore('demo:videos', [video, ...existing])
    return video
  }
}
