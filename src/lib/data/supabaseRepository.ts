import type {
  AppMode,
  Category,
  Channel,
  Comment,
  CreateCommentInput,
  CreatePlaylistInput,
  CreateVideoInput,
  NotificationItem,
  Playlist,
  PlaylistKind,
  PlaylistSummary,
  PlaylistWithVideos,
  ReactionValue,
  UpdateChannelInput,
  UpdatePlaylistInput,
  Video,
  VideoQuery,
  VideoWithChannel,
  WatchHistoryItem,
} from '@/types'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { AppRepository, CommentSort, UploadBucket } from './repository'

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
  return {
    ...row,
    tags: row.tags ?? [],
    is_short: row.is_short ?? false,
    visibility: row.visibility ?? 'public',
    channel,
  }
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

  private async currentUserId(): Promise<string> {
    const { data, error } = await this.db.auth.getUser()
    if (error || !data.user) throw new Error('You need to sign in first')
    return data.user.id
  }

  /* --------------------------------- catalog --------------------------------- */

  async listCategories(): Promise<Category[]> {
    const { data, error } = await this.db.from('categories').select('id, name, sort_order').order('sort_order')
    if (error) throw error
    return (data ?? []) as Category[]
  }

  async listChannels(text?: string): Promise<Channel[]> {
    let request = this.db.from('channels').select('*').order('subscribers_count', { ascending: false })
    const search = text ? sanitizeSearch(text) : ''
    if (search) {
      request = request.or(
        `name.ilike.%${search}%,handle.ilike.%${search}%,description.ilike.%${search}%`,
      )
    }
    const { data, error } = await request
    if (error) throw error
    return (data ?? []) as Channel[]
  }

  async listVideos(query: VideoQuery = {}): Promise<VideoWithChannel[]> {
    const {
      categoryId,
      channelId,
      query: text,
      sort = 'relevance',
      limit = 48,
      offset = 0,
      excludeVideoId,
      includeShorts = false,
    } = query
    const includeAll = Boolean((query as VideoQuery & { includeAll?: boolean }).includeAll)
    let request = this.db.from('videos').select(VIDEO_SELECT)

    if (!includeAll) request = request.eq('visibility', 'public')
    if (!includeShorts) request = request.eq('is_short', false)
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
      .eq('visibility', 'public')
      .eq('is_short', false)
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

  async getChannelByHandle(handle: string): Promise<Channel | null> {
    const clean = handle.trim().replace(/^@/, '')
    const { data, error } = await this.db
      .from('channels')
      .select('*')
      .in('handle', [clean, `@${clean}`])
      .limit(1)
    if (error) throw error
    return ((data ?? []) as Channel[])[0] ?? null
  }

  async listShorts(limit = 30): Promise<VideoWithChannel[]> {
    const { data, error } = await this.db
      .from('videos')
      .select(VIDEO_SELECT)
      .eq('is_short', true)
      .eq('visibility', 'public')
      .order('published_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return ((data ?? []) as Array<Video & { channel: MaybeArray<Channel> }>).map(mapVideo)
  }

  async updateChannel(channelId: string, input: UpdateChannelInput): Promise<Channel> {
    const patch: Record<string, unknown> = {}
    if (input.name !== undefined) patch.name = input.name
    if (input.description !== undefined) patch.description = input.description
    if (input.avatarUrl !== undefined) patch.avatar_url = input.avatarUrl
    if (input.bannerUrl !== undefined) patch.banner_url = input.bannerUrl
    const { data, error } = await this.db.from('channels').update(patch).eq('id', channelId).select('*').single()
    if (error) throw error
    return data as Channel
  }

  /* --------------------------------- comments --------------------------------- */

  async listComments(videoId: string, sort: CommentSort = 'top'): Promise<Comment[]> {
    const { data, error } = await this.db.from('comments').select('*').eq('video_id', videoId)
    if (error) throw error
    const list = ((data ?? []) as Comment[]).map(mapComment)
    return list.sort((a, b) => {
      if (sort === 'top' && b.likes_count !== a.likes_count) return b.likes_count - a.likes_count
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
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

  async toggleCommentLike(userId: string, commentId: string): Promise<boolean> {
    const existing = await this.db
      .from('comment_likes')
      .select('comment_id')
      .eq('user_id', userId)
      .eq('comment_id', commentId)
      .maybeSingle()
    if (existing.error) throw existing.error
    if (existing.data) {
      const { error } = await this.db
        .from('comment_likes')
        .delete()
        .eq('user_id', userId)
        .eq('comment_id', commentId)
      if (error) throw error
      return false
    }
    const { error } = await this.db.from('comment_likes').insert({ user_id: userId, comment_id: commentId })
    if (error) throw error
    return true
  }

  async getLikedCommentIds(userId: string, commentIds: string[]): Promise<string[]> {
    if (commentIds.length === 0) return []
    const { data, error } = await this.db
      .from('comment_likes')
      .select('comment_id')
      .eq('user_id', userId)
      .in('comment_id', commentIds)
    if (error) throw error
    return ((data ?? []) as Array<{ comment_id: string }>).map((row) => row.comment_id)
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

  async listSubscriptionVideos(userId: string, limit = 48): Promise<VideoWithChannel[]> {
    const channelIds = await this.getSubscribedChannelIds(userId)
    if (channelIds.length === 0) return []
    const { data, error } = await this.db
      .from('videos')
      .select(VIDEO_SELECT)
      .in('channel_id', channelIds)
      .eq('visibility', 'public')
      .eq('is_short', false)
      .order('published_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return ((data ?? []) as Array<Video & { channel: MaybeArray<Channel> }>).map(mapVideo)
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

  async removeWatchHistoryEntry(userId: string, videoId: string): Promise<void> {
    const { error } = await this.db
      .from('watch_history')
      .delete()
      .eq('user_id', userId)
      .eq('video_id', videoId)
    if (error) throw error
  }

  async clearWatchHistory(userId: string): Promise<void> {
    const { error } = await this.db.from('watch_history').delete().eq('user_id', userId)
    if (error) throw error
  }

  /* --------------------------------- playlists --------------------------------- */

  async listPlaylists(userId: string): Promise<PlaylistSummary[]> {
    const { data, error } = await this.db
      .from('playlists')
      .select('*')
      .eq('user_id', userId)
      .eq('kind', 'custom')
      .order('updated_at', { ascending: false })
    if (error) throw error
    const playlists = (data ?? []) as Playlist[]
    if (playlists.length === 0) return []
    const { data: items, error: itemsError } = await this.db
      .from('playlist_items')
      .select('playlist_id, video_id, position')
      .in(
        'playlist_id',
        playlists.map((p) => p.id),
      )
      .order('position', { ascending: false })
    if (itemsError) throw itemsError
    const byPlaylist = new Map<string, string[]>()
    for (const row of (items ?? []) as Array<{ playlist_id: string; video_id: string }>) {
      const list = byPlaylist.get(row.playlist_id) ?? []
      list.push(row.video_id)
      byPlaylist.set(row.playlist_id, list)
    }
    return playlists.map((p) => {
      const ids = byPlaylist.get(p.id) ?? []
      return { ...p, item_count: ids.length, video_ids: ids }
    })
  }

  async getPlaylist(playlistId: string): Promise<PlaylistWithVideos | null> {
    if (playlistId === 'WL' || playlistId === 'LL') {
      const userId = await this.currentUserId()
      const kind: PlaylistKind = playlistId === 'WL' ? 'watch_later' : 'liked'
      const { data, error } = await this.db
        .from('playlists')
        .select('*')
        .eq('user_id', userId)
        .eq('kind', kind)
        .maybeSingle()
      if (error) throw error
      const videos =
        playlistId === 'WL' ? await this.listWatchLater(userId) : await this.listLikedVideos(userId)
      const now = new Date().toISOString()
      const playlist: PlaylistWithVideos =
        (data as Playlist | null) !== null
          ? { ...(data as Playlist), videos }
          : {
              id: playlistId,
              user_id: userId,
              title: playlistId === 'WL' ? 'Watch later' : 'Liked videos',
              description: null,
              visibility: 'private',
              kind,
              created_at: now,
              updated_at: now,
              videos,
            }
      return playlist
    }
    const { data, error } = await this.db.from('playlists').select('*').eq('id', playlistId).maybeSingle()
    if (error) throw error
    if (!data) return null
    const { data: items, error: itemsError } = await this.db
      .from('playlist_items')
      .select('video:videos(*, channel:channels(*))')
      .eq('playlist_id', playlistId)
      .order('position', { ascending: false })
    if (itemsError) throw itemsError
    const videos = ((items ?? []) as Array<{ video: MaybeArray<Video & { channel: MaybeArray<Channel> }> }>)
      .map((row) => one(row.video))
      .filter((v): v is Video & { channel: MaybeArray<Channel> } => Boolean(v))
      .map(mapVideo)
    return { ...(data as Playlist), videos }
  }

  async createPlaylist(userId: string, input: CreatePlaylistInput): Promise<Playlist> {
    const { data, error } = await this.db
      .from('playlists')
      .insert({
        user_id: userId,
        title: input.title.trim().slice(0, 100),
        description: input.description?.trim() || null,
        visibility: input.visibility ?? 'private',
        kind: 'custom',
      })
      .select('*')
      .single()
    if (error) throw error
    return data as Playlist
  }

  async updatePlaylist(playlistId: string, input: UpdatePlaylistInput): Promise<Playlist> {
    const patch: Record<string, unknown> = {}
    if (input.title !== undefined) patch.title = input.title.trim().slice(0, 100)
    if (input.description !== undefined) patch.description = input.description
    if (input.visibility !== undefined) patch.visibility = input.visibility
    const { data, error } = await this.db.from('playlists').update(patch).eq('id', playlistId).select('*').single()
    if (error) throw error
    return data as Playlist
  }

  async deletePlaylist(playlistId: string): Promise<void> {
    const { error } = await this.db.from('playlists').delete().eq('id', playlistId)
    if (error) throw error
  }

  async addToPlaylist(playlistId: string, videoId: string): Promise<void> {
    if (playlistId === 'WL') {
      const userId = await this.currentUserId()
      const playlist = await this.getSystemPlaylist(userId, 'watch_later', 'Watch later')
      await this.insertPlaylistItem(playlist, videoId)
      return
    }
    if (playlistId === 'LL') {
      const userId = await this.currentUserId()
      await this.setVideoReaction(userId, videoId, 1)
      return
    }
    await this.insertPlaylistItem(playlistId, videoId)
  }

  private async insertPlaylistItem(playlistId: string, videoId: string): Promise<void> {
    const existing = await this.db
      .from('playlist_items')
      .select('id')
      .eq('playlist_id', playlistId)
      .eq('video_id', videoId)
      .maybeSingle()
    if (existing.error) throw existing.error
    if (existing.data) return
    const last = await this.db
      .from('playlist_items')
      .select('position')
      .eq('playlist_id', playlistId)
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (last.error) throw last.error
    const position = ((last.data as { position: number } | null)?.position ?? 0) + 1
    const { error } = await this.db
      .from('playlist_items')
      .insert({ playlist_id: playlistId, video_id: videoId, position })
    if (error) throw error
  }

  async removeFromPlaylist(playlistId: string, videoId: string): Promise<void> {
    if (playlistId === 'WL') {
      const userId = await this.currentUserId()
      const playlist = await this.getSystemPlaylist(userId, 'watch_later', 'Watch later')
      const { error } = await this.db
        .from('playlist_items')
        .delete()
        .eq('playlist_id', playlist)
        .eq('video_id', videoId)
      if (error) throw error
      return
    }
    if (playlistId === 'LL') {
      const userId = await this.currentUserId()
      await this.setVideoReaction(userId, videoId, null)
      return
    }
    const { error } = await this.db
      .from('playlist_items')
      .delete()
      .eq('playlist_id', playlistId)
      .eq('video_id', videoId)
    if (error) throw error
  }

  /* ------------------------------ notifications ------------------------------ */

  async listNotifications(userId: string): Promise<NotificationItem[]> {
    const { data, error } = await this.db
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as NotificationItem[]
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    const { error } = await this.db.from('notifications').update({ read: true }).eq('user_id', userId)
    if (error) throw error
  }

  /* --------------------------------- upload --------------------------------- */

  async ensureUserChannel(userId: string, displayName: string): Promise<Channel> {
    const existing = await this.db.from('channels').select('*').eq('owner_id', userId).limit(1)
    if (existing.error) throw existing.error
    const found = ((existing.data ?? []) as Channel[])[0]
    if (found) return found
    const slug = userId.replace(/-/g, '').slice(0, 10)
    const { data, error } = await this.db
      .from('channels')
      .insert({
        owner_id: userId,
        handle: `@user_${slug}`,
        name: (displayName.trim() || 'Your channel').slice(0, 80),
        avatar_url: `https://picsum.photos/seed/mewtube-avatar-${encodeURIComponent(userId)}/128/128`,
        banner_url: `https://picsum.photos/seed/mewtube-banner-${encodeURIComponent(userId)}/1600/300`,
        description: null,
      })
      .select('*')
      .single()
    if (error) throw error
    return data as Channel
  }

  async uploadToBucket(bucket: UploadBucket, userId: string, file: File): Promise<string> {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-60)
    const path = `${userId}/${Date.now()}-${safeName}`
    const { error } = await this.db.storage.from(bucket).upload(path, file, { upsert: false })
    if (error) throw error
    const { data } = this.db.storage.from(bucket).getPublicUrl(path)
    return data.publicUrl
  }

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
        visibility: input.visibility ?? 'public',
        published_at: now,
      })
      .select('*')
      .single()
    if (error) throw error
    return data as Video
  }
}
