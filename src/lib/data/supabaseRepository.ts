import type {
  AppMode,
  Category,
  Channel,
  Comment,
  CreateCommentInput,
  CreateVideoInput,
  PlaylistKind,
  ReactionValue,
  Video,
  VideoQuery,
  VideoWithChannel,
  WatchHistoryItem,
} from '@/types'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { AppRepository } from './repository'

/**
 * SupabaseRepository: the real backend. It uses the anon key with Row Level
 * Security enabled (see supabase/schema.sql), so every query runs as the
 * signed-in user or as an anonymous visitor.
 *
 * PostgREST join shapes: `channel:channels(*)` and `video:videos(*, channel:channels(*))`.
 */

const VIDEO_SELECT = '*, channel:channels(*)'

type MaybeArray<T> = T | T[] | null

function one<T>(value: MaybeArray<T>): T | null {
  if (!value) return null
  return Array.isArray(value) ? (value[0] ?? null) : value
}

function mapVideo(row: Video & { channel: MaybeArray<Channel> }): VideoWithChannel {
  const channel = one(row.channel)
  if (!channel) throw new Error(`Video ${row.id} has no channel`)
  return { ...row, tags: row.tags ?? [], channel }
}

/** Comments store a snapshot of the author name and avatar (see supabase/schema.sql). */
function mapComment(row: Comment): Comment {
  return {
    ...row,
    author_name: row.author_name || 'Mewtube user',
    author_avatar_url: row.author_avatar_url ?? '',
    parent_id: row.parent_id ?? null,
  }
}

/** Strip characters that would break a PostgREST `or=(...)` filter. */
function sanitizeSearch(text: string): string {
  return text.replace(/[,()%*\\'"]/g, ' ').replace(/\s+/g, ' ').trim()
}

export class SupabaseRepository implements AppRepository {
  readonly mode: AppMode = 'supabase'

  private get db() {
    return getSupabaseClient()
  }

  /* --------------------------------- catalog --------------------------------- */

  async listCategories(): Promise<Category[]> {
    const { data, error } = await this.db.from('categories').select('id, name, sort_order').order('sort_order')
    if (error) throw error
    return (data ?? []) as Category[]
  }

  async listVideos(query: VideoQuery = {}): Promise<VideoWithChannel[]> {
    const { categoryId, channelId, query: text, sort = 'relevance', limit = 48, offset = 0, excludeVideoId } = query
    let request = this.db.from('videos').select(VIDEO_SELECT)

    if (categoryId && categoryId !== 'all') request = request.eq('category_id', categoryId)
    if (channelId) request = request.eq('channel_id', channelId)
    if (excludeVideoId) request = request.neq('id', excludeVideoId)

    const search = text ? sanitizeSearch(text) : ''
    if (search) {
      // Title + description search. Tags are matched in demo mode only.
      request = request.or(`title.ilike.%${search}%,description.ilike.%${search}%`)
    }

    if (sort === 'views') request = request.order('views_count', { ascending: false })
    else request = request.order('published_at', { ascending: false })

    const { data, error } = await request.range(offset, offset + Math.max(0, limit) - 1)
    if (error) throw error
    return ((data ?? []) as Array<Video & { channel: MaybeArray<Channel> }>).map(mapVideo)
  }

  async getVideo(id: string): Promise<VideoWithChannel | null> {
    const { data, error } = await this.db.from('videos').select(VIDEO_SELECT).eq('id', id).maybeSingle()
    if (error) throw error
    return data ? mapVideo(data as Video & { channel: MaybeArray<Channel> }) : null
  }

  async getVideosByIds(ids: string[]): Promise<VideoWithChannel[]> {
    if (ids.length === 0) return []
    const { data, error } = await this.db.from('videos').select(VIDEO_SELECT).in('id', ids)
    if (error) throw error
    const byId = new Map(
      ((data ?? []) as Array<Video & { channel: MaybeArray<Channel> }>).map((row) => [row.id, mapVideo(row)]),
    )
    return ids.map((id) => byId.get(id)).filter((v): v is VideoWithChannel => Boolean(v))
  }

  async getRecommendedVideos(videoId: string, limit = 12): Promise<VideoWithChannel[]> {
    const current = await this.getVideo(videoId)
    const { data, error } = await this.db
      .from('videos')
      .select(VIDEO_SELECT)
      .neq('id', videoId)
      .order('views_count', { ascending: false })
      .limit(limit * 2)
    if (error) throw error
    const rows = ((data ?? []) as Array<Video & { channel: MaybeArray<Channel> }>).map(mapVideo)
    if (!current) return rows.slice(0, limit)
    const sameCategory = rows.filter((v) => v.category_id === current.category_id)
    const rest = rows.filter((v) => v.category_id !== current.category_id)
    return [...sameCategory, ...rest].slice(0, limit)
  }

  async getChannel(channelId: string): Promise<Channel | null> {
    const { data, error } = await this.db.from('channels').select('*').eq('id', channelId).maybeSingle()
    if (error) throw error
    return (data as Channel | null) ?? null
  }

  /* --------------------------------- comments --------------------------------- */

  async listComments(videoId: string): Promise<Comment[]> {
    const { data, error } = await this.db
      .from('comments')
      .select('*')
      .eq('video_id', videoId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return ((data ?? []) as Comment[]).map(mapComment)
  }

  async addComment(input: CreateCommentInput): Promise<Comment> {
    const { data, error } = await this.db
      .from('comments')
      .insert({
        video_id: input.videoId,
        author_id: input.userId,
        author_name: input.authorName,
        author_avatar_url: input.authorAvatarUrl,
        content: input.content.trim(),
        parent_id: input.parentId ?? null,
      })
      .select('*')
      .single()
    if (error) throw error
    return mapComment(data as Comment)
  }

  /* --------------------------------- reactions --------------------------------- */

  async getUserReaction(userId: string, videoId: string): Promise<ReactionValue | null> {
    const { data, error } = await this.db
      .from('likes')
      .select('value')
      .eq('user_id', userId)
      .eq('video_id', videoId)
      .maybeSingle()
    if (error) throw error
    return data ? ((data as { value: ReactionValue }).value ?? null) : null
  }

  async setVideoReaction(userId: string, videoId: string, value: ReactionValue | null): Promise<void> {
    if (value === null) {
      const { error } = await this.db.from('likes').delete().eq('user_id', userId).eq('video_id', videoId)
      if (error) throw error
      return
    }
    const { error } = await this.db
      .from('likes')
      .upsert({ user_id: userId, video_id: videoId, value }, { onConflict: 'user_id,video_id' })
    if (error) throw error
  }

  /* ------------------------------- subscriptions ------------------------------- */

  async getSubscribedChannelIds(userId: string): Promise<string[]> {
    const { data, error } = await this.db.from('subscriptions').select('channel_id').eq('subscriber_id', userId)
    if (error) throw error
    return ((data ?? []) as Array<{ channel_id: string }>).map((row) => row.channel_id)
  }

  async setSubscription(userId: string, channelId: string, subscribed: boolean): Promise<void> {
    if (subscribed) {
      const { error } = await this.db
        .from('subscriptions')
        .upsert({ subscriber_id: userId, channel_id: channelId }, { onConflict: 'subscriber_id,channel_id' })
      if (error) throw error
      return
    }
    const { error } = await this.db
      .from('subscriptions')
      .delete()
      .eq('subscriber_id', userId)
      .eq('channel_id', channelId)
    if (error) throw error
  }

  /* --------------------------- watch later / liked / history --------------------------- */

  private async getSystemPlaylist(userId: string, kind: PlaylistKind, title: string): Promise<string> {
    const existing = await this.db
      .from('playlists')
      .select('id')
      .eq('user_id', userId)
      .eq('kind', kind)
      .maybeSingle()
    if (existing.error) throw existing.error
    if (existing.data) return (existing.data as { id: string }).id

    const created = await this.db
      .from('playlists')
      .insert({ user_id: userId, title, description: null, visibility: 'private', kind })
      .select('id')
      .single()
    if (created.error) throw created.error
    return (created.data as { id: string }).id
  }

  async listWatchLater(userId: string): Promise<VideoWithChannel[]> {
    const { data: playlist, error: playlistError } = await this.db
      .from('playlists')
      .select('id')
      .eq('user_id', userId)
      .eq('kind', 'watch_later')
      .maybeSingle()
    if (playlistError) throw playlistError
    if (!playlist) return []

    const { data, error } = await this.db
      .from('playlist_items')
      .select('video:videos(*, channel:channels(*))')
      .eq('playlist_id', (playlist as { id: string }).id)
      .order('position', { ascending: false })
    if (error) throw error
    return ((data ?? []) as Array<{ video: MaybeArray<Video & { channel: MaybeArray<Channel> }> }>)
      .map((row) => one(row.video))
      .filter((v): v is Video & { channel: MaybeArray<Channel> } => Boolean(v))
      .map(mapVideo)
  }

  async toggleWatchLater(userId: string, videoId: string): Promise<boolean> {
    const playlistId = await this.getSystemPlaylist(userId, 'watch_later', 'Watch later')
    const { data: existing, error: existingError } = await this.db
      .from('playlist_items')
      .select('id, position')
      .eq('playlist_id', playlistId)
      .eq('video_id', videoId)
      .maybeSingle()
    if (existingError) throw existingError

    if (existing) {
      const { error } = await this.db.from('playlist_items').delete().eq('id', (existing as { id: string }).id)
      if (error) throw error
      return false
    }

    const { data: last, error: lastError } = await this.db
      .from('playlist_items')
      .select('position')
      .eq('playlist_id', playlistId)
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (lastError) throw lastError
    const position = ((last as { position: number } | null)?.position ?? 0) + 1

    const { error } = await this.db
      .from('playlist_items')
      .insert({ playlist_id: playlistId, video_id: videoId, position })
    if (error) throw error
    return true
  }

  async listLikedVideos(userId: string): Promise<VideoWithChannel[]> {
    const { data, error } = await this.db
      .from('likes')
      .select('video:videos(*, channel:channels(*))')
      .eq('user_id', userId)
      .eq('value', 1)
      .order('created_at', { ascending: false })
    if (error) throw error
    return ((data ?? []) as Array<{ video: MaybeArray<Video & { channel: MaybeArray<Channel> }> }>)
      .map((row) => one(row.video))
      .filter((v): v is Video & { channel: MaybeArray<Channel> } => Boolean(v))
      .map(mapVideo)
  }

  async listWatchHistory(userId: string, limit = 100): Promise<WatchHistoryItem[]> {
    const { data, error } = await this.db
      .from('watch_history')
      .select('*, video:videos(*, channel:channels(*))')
      .eq('user_id', userId)
      .order('watched_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return ((data ?? []) as Array<WatchHistoryItem & { video: MaybeArray<Video & { channel: MaybeArray<Channel> }> }>)
      .map((row) => {
        const video = one(row.video)
        return video ? { ...row, video: mapVideo(video) } : null
      })
      .filter((row): row is WatchHistoryItem => Boolean(row))
  }

  async recordWatchHistory(userId: string, videoId: string, progressSeconds: number): Promise<void> {
    const { error } = await this.db.from('watch_history').upsert(
      {
        user_id: userId,
        video_id: videoId,
        progress_seconds: Math.max(0, Math.floor(progressSeconds)),
        watched_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,video_id' },
    )
    if (error) throw error
  }

  /* --------------------------------- upload --------------------------------- */

  async createVideo(input: CreateVideoInput): Promise<Video> {
    const now = new Date().toISOString()
    const { data, error } = await this.db
      .from('videos')
      .insert({
        channel_id: input.channelId,
        title: input.title,
        description: input.description,
        thumbnail_url: input.thumbnailUrl,
        video_url: input.videoUrl,
        duration_seconds: Math.max(0, Math.round(input.durationSeconds)),
        category_id: input.categoryId,
        tags: input.tags,
        published_at: now,
      })
      .select('*')
      .single()
    if (error) throw error
    return data as Video
  }
}
