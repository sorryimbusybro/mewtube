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
  PlaylistItem,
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
import {
  DEMO_CATEGORIES,
  DEMO_CHANNELS,
  DEMO_COMMENTS,
  DEMO_NOTIFICATIONS,
  DEMO_USER,
  DEMO_VIDEOS,
} from '@/data/demo'
import { readStore, removeStore, writeStore } from './localStore'
import type { AppRepository, CommentSort, UploadBucket } from './repository'

/**
 * DemoRepository: bundled catalog + localStorage for everything the user creates.
 *
 * Storage keys (all prefixed with `mewtube:` by localStore):
 *   demo:session                  AuthUser | null
 *   demo:reactions:<userId>       Record<videoId, 1 | -1>
 *   demo:videoDeltas              Record<videoId, { likes: number; dislikes: number }>
 *   demo:comments:<videoId>       Comment[]            (user-added comments and replies)
 *   demo:commentLikes:<userId>    Record<commentId, true>
 *   demo:commentDeltas            Record<commentId, number>
 *   demo:subscriptions:<id>       string[]             (channel ids)
 *   demo:watchLater:<userId>      string[]             (video ids, newest first)
 *   demo:history:<userId>         WatchHistoryItem[]   (newest first)
 *   demo:videos                   Video[]              (user-uploaded videos)
 *   demo:userChannels             Record<userId, Channel>
 *   demo:playlists                Playlist[]           (all custom playlists)
 *   demo:playlistItems:<id>       PlaylistItem[]
 *   demo:notifications:<userId>   NotificationItem[]
 */

const LATENCY_MS = 180

function wait(ms = LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function normalize(text: string): string {
  return text.toLowerCase().trim()
}

function isPublic(video: Video): boolean {
  return (video.visibility ?? 'public') === 'public' && !video.is_short
}

function sessionUserId(): string {
  const session = readStore<{ id: string } | null>('demo:session', null)
  return session?.id ?? DEMO_USER.id
}

function compressImage(file: File, maxWidth = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the image'))
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(1, img.width))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.72))
      }
      img.onerror = () => resolve(String(reader.result))
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export class DemoRepository implements AppRepository {
  readonly mode: AppMode = 'demo'

  /* --------------------------------- helpers --------------------------------- */

  private allChannels(): Channel[] {
    const userChannels = readStore<Record<string, Channel>>('demo:userChannels', {})
    return [...Object.values(userChannels), ...DEMO_CHANNELS]
  }

  private allVideos(): VideoWithChannel[] {
    const uploaded = readStore<Video[]>('demo:videos', [])
    const deltas = readStore<Record<string, { likes: number; dislikes: number }>>('demo:videoDeltas', {})
    const channels = this.allChannels()
    return [...uploaded, ...DEMO_VIDEOS].map((video) => {
      const channel = channels.find((c) => c.id === video.channel_id) ?? {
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
        is_short: video.is_short ?? false,
        visibility: video.visibility ?? 'public',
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

  private commentDeltas(): Record<string, number> {
    return readStore<Record<string, number>>('demo:commentDeltas', {})
  }

  private allComments(videoId: string): Comment[] {
    const seeded = DEMO_COMMENTS.filter((c) => c.video_id === videoId)
    const added = readStore<Comment[]>(`demo:comments:${videoId}`, [])
    const deltas = this.commentDeltas()
    return [...added, ...seeded].map((c) => ({
      ...c,
      likes_count: Math.max(0, c.likes_count + (deltas[c.id] ?? 0)),
    }))
  }

  /* --------------------------------- catalog --------------------------------- */

  async listCategories(): Promise<Category[]> {
    await wait(60)
    return [...DEMO_CATEGORIES].sort((a, b) => a.sort_order - b.sort_order)
  }

  async listChannels(text?: string): Promise<Channel[]> {
    await wait(80)
    const terms = normalize(text ?? '')
      .split(/\s+/)
      .filter(Boolean)
    const list = this.allChannels().filter((channel) => {
      if (terms.length === 0) return true
      const haystack = normalize(`${channel.name} ${channel.handle} ${channel.description ?? ''}`)
      return terms.every((term) => haystack.includes(term))
    })
    return [...list].sort((a, b) => b.subscribers_count - a.subscribers_count)
  }

  async listVideos(query: VideoQuery = {}): Promise<VideoWithChannel[]> {
    await wait()
    const {
      categoryId,
      channelId,
      query: text,
      sort = 'relevance',
      limit,
      offset = 0,
      excludeVideoId,
      includeShorts = false,
    } = query
    // `includeAll` (set by owner-only views) is not part of the public VideoQuery type.
    const includeAll = Boolean((query as VideoQuery & { includeAll?: boolean }).includeAll)
    let items = this.allVideos()

    if (!includeAll) items = items.filter((v) => (v.visibility ?? 'public') === 'public')
    if (!includeShorts) items = items.filter((v) => !v.is_short)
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
    const others = this.allVideos().filter(
      (v) => v.id !== videoId && isPublic(v) && !v.is_short,
    )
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
    return this.allChannels().find((c) => c.id === channelId) ?? null
  }

  async getChannelByHandle(handle: string): Promise<Channel | null> {
    await wait(60)
    const clean = normalize(handle).replace(/^@/, '')
    return this.allChannels().find((c) => normalize(c.handle).replace(/^@/, '') === clean) ?? null
  }

  async listShorts(limit = 30): Promise<VideoWithChannel[]> {
    await wait(120)
    return this.allVideos()
      .filter((v) => v.is_short && (v.visibility ?? 'public') === 'public')
      .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
      .slice(0, limit)
  }

  async updateChannel(channelId: string, input: UpdateChannelInput): Promise<Channel> {
    await wait(80)
    const channels = readStore<Record<string, Channel>>('demo:userChannels', {})
    const entry = Object.entries(channels).find(([, c]) => c.id === channelId)
    if (!entry) throw new Error('You can only edit your own channel')
    const [userId, current] = entry
    const next: Channel = {
      ...current,
      name: input.name?.trim() || current.name,
      description: input.description === undefined ? current.description : input.description,
      avatar_url: input.avatarUrl ?? current.avatar_url,
      banner_url: input.bannerUrl === undefined ? current.banner_url : input.bannerUrl,
    }
    channels[userId] = next
    writeStore('demo:userChannels', channels)
    return next
  }

  /* --------------------------------- comments --------------------------------- */

  async listComments(videoId: string, sort: CommentSort = 'top'): Promise<Comment[]> {
    await wait(100)
    const list = this.allComments(videoId)
    return list.sort((a, b) => {
      if (sort === 'top' && b.likes_count !== a.likes_count) return b.likes_count - a.likes_count
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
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

  async toggleCommentLike(userId: string, commentId: string): Promise<boolean> {
    await wait(50)
    const key = `demo:commentLikes:${userId}`
    const likes = readStore<Record<string, true>>(key, {})
    const liked = Boolean(likes[commentId])
    if (liked) delete likes[commentId]
    else likes[commentId] = true
    writeStore(key, likes)
    const deltas = this.commentDeltas()
    deltas[commentId] = (deltas[commentId] ?? 0) + (liked ? -1 : 1)
    writeStore('demo:commentDeltas', deltas)
    return !liked
  }

  async getLikedCommentIds(userId: string, commentIds: string[]): Promise<string[]> {
    await wait(30)
    const likes = readStore<Record<string, true>>(`demo:commentLikes:${userId}`, {})
    return commentIds.filter((id) => likes[id])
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

  async listSubscriptionVideos(userId: string, limit = 48): Promise<VideoWithChannel[]> {
    await wait()
    const channelIds = await this.getSubscribedChannelIds(userId)
    return this.allVideos()
      .filter((v) => channelIds.includes(v.channel_id) && isPublic(v))
      .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
      .slice(0, limit)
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

  async removeWatchHistoryEntry(userId: string, videoId: string): Promise<void> {
    await wait(60)
    const key = `demo:history:${userId}`
    const entries = readStore<WatchHistoryItem[]>(key, [])
    writeStore(
      key,
      entries.filter((e) => e.video_id !== videoId),
    )
  }

  async clearWatchHistory(userId: string): Promise<void> {
    await wait(60)
    removeStore(`demo:history:${userId}`)
  }

  /* --------------------------------- playlists --------------------------------- */

  private allPlaylists(): Playlist[] {
    return readStore<Playlist[]>('demo:playlists', [])
  }

  private items(playlistId: string): PlaylistItem[] {
    return readStore<PlaylistItem[]>(`demo:playlistItems:${playlistId}`, [])
  }

  async listPlaylists(userId: string): Promise<PlaylistSummary[]> {
    await wait(80)
    return this.allPlaylists()
      .filter((p) => p.user_id === userId && p.kind === 'custom')
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .map((p) => {
        const items = this.items(p.id).sort((a, b) => b.position - a.position)
        return { ...p, item_count: items.length, video_ids: items.map((i) => i.video_id) }
      })
  }

  async getPlaylist(playlistId: string): Promise<PlaylistWithVideos | null> {
    await wait(100)
    if (playlistId === 'WL' || playlistId === 'LL') {
      const userId = sessionUserId()
      const ids =
        playlistId === 'WL'
          ? readStore<string[]>(`demo:watchLater:${userId}`, [])
          : Object.entries(readStore<Record<string, ReactionValue>>(`demo:reactions:${userId}`, {}))
              .filter(([, value]) => value === 1)
              .map(([id]) => id)
      const now = new Date().toISOString()
      return {
        id: playlistId,
        user_id: userId,
        title: playlistId === 'WL' ? 'Watch later' : 'Liked videos',
        description: null,
        visibility: 'private',
        kind: playlistId === 'WL' ? 'watch_later' : 'liked',
        created_at: now,
        updated_at: now,
        videos: await this.getVideosByIds(ids),
      }
    }
    const playlist = this.allPlaylists().find((p) => p.id === playlistId)
    if (!playlist) return null
    const ids = this.items(playlistId)
      .sort((a, b) => b.position - a.position)
      .map((i) => i.video_id)
    return { ...playlist, videos: await this.getVideosByIds(ids) }
  }

  async createPlaylist(userId: string, input: CreatePlaylistInput): Promise<Playlist> {
    await wait(80)
    const now = new Date().toISOString()
    const playlist: Playlist = {
      id: `pl-local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      user_id: userId,
      title: input.title.trim().slice(0, 100),
      description: input.description?.trim() || null,
      visibility: input.visibility ?? 'private',
      kind: 'custom',
      created_at: now,
      updated_at: now,
    }
    writeStore('demo:playlists', [playlist, ...this.allPlaylists()])
    return playlist
  }

  async updatePlaylist(playlistId: string, input: UpdatePlaylistInput): Promise<Playlist> {
    await wait(80)
    const list = this.allPlaylists()
    const index = list.findIndex((p) => p.id === playlistId)
    if (index < 0) throw new Error('Playlist not found')
    const current = list[index]
    const next: Playlist = {
      ...current,
      title: input.title !== undefined ? input.title.trim().slice(0, 100) || current.title : current.title,
      description: input.description === undefined ? current.description : input.description,
      visibility: input.visibility ?? current.visibility,
      updated_at: new Date().toISOString(),
    }
    list[index] = next
    writeStore('demo:playlists', list)
    return next
  }

  async deletePlaylist(playlistId: string): Promise<void> {
    await wait(80)
    writeStore(
      'demo:playlists',
      this.allPlaylists().filter((p) => p.id !== playlistId),
    )
    removeStore(`demo:playlistItems:${playlistId}`)
  }

  async addToPlaylist(playlistId: string, videoId: string): Promise<void> {
    await wait(60)
    if (playlistId === 'WL') {
      const userId = sessionUserId()
      const key = `demo:watchLater:${userId}`
      const ids = readStore<string[]>(key, [])
      if (!ids.includes(videoId)) writeStore(key, [videoId, ...ids])
      return
    }
    if (playlistId === 'LL') {
      await this.setVideoReaction(sessionUserId(), videoId, 1)
      return
    }
    const playlist = this.allPlaylists().find((p) => p.id === playlistId)
    if (!playlist) throw new Error('Playlist not found')
    const items = this.items(playlistId)
    if (items.some((i) => i.video_id === videoId)) return
    const position = items.reduce((max, item) => Math.max(max, item.position), 0) + 1
    const item: PlaylistItem = {
      id: `pli-local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      playlist_id: playlistId,
      video_id: videoId,
      position,
      added_at: new Date().toISOString(),
    }
    writeStore(`demo:playlistItems:${playlistId}`, [...items, item])
    this.touchPlaylist(playlistId)
  }

  async removeFromPlaylist(playlistId: string, videoId: string): Promise<void> {
    await wait(60)
    if (playlistId === 'WL') {
      const userId = sessionUserId()
      const key = `demo:watchLater:${userId}`
      writeStore(
        key,
        readStore<string[]>(key, []).filter((id) => id !== videoId),
      )
      return
    }
    if (playlistId === 'LL') {
      await this.setVideoReaction(sessionUserId(), videoId, null)
      return
    }
    writeStore(
      `demo:playlistItems:${playlistId}`,
      this.items(playlistId).filter((i) => i.video_id !== videoId),
    )
    this.touchPlaylist(playlistId)
  }

  private touchPlaylist(playlistId: string): void {
    const list = this.allPlaylists()
    const index = list.findIndex((p) => p.id === playlistId)
    if (index < 0) return
    list[index] = { ...list[index], updated_at: new Date().toISOString() }
    writeStore('demo:playlists', list)
  }

  /* ------------------------------ notifications ------------------------------ */

  async listNotifications(userId: string): Promise<NotificationItem[]> {
    await wait(80)
    const key = `demo:notifications:${userId}`
    const stored = readStore<NotificationItem[] | null>(key, null)
    if (stored) return stored
    const seeded = DEMO_NOTIFICATIONS.map((n) => ({
      ...n,
      user_id: userId,
      link: n.kind === 'video_like' ? '/feed/you' : n.link,
    }))
    writeStore(key, seeded)
    return seeded
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    await wait(60)
    const key = `demo:notifications:${userId}`
    const list = await this.listNotifications(userId)
    writeStore(
      key,
      list.map((n) => ({ ...n, read: true })),
    )
  }

  /* --------------------------------- upload --------------------------------- */

  async ensureUserChannel(userId: string, displayName: string): Promise<Channel> {
    await wait(60)
    const channels = readStore<Record<string, Channel>>('demo:userChannels', {})
    if (channels[userId]) return channels[userId]
    const slug = userId
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(-12)
    const channel: Channel = {
      id: `ch-user-${userId}`,
      owner_id: userId,
      handle: `@${slug || 'you'}`,
      name: displayName.trim() || 'Your channel',
      avatar_url: `https://picsum.photos/seed/mewtube-avatar-${encodeURIComponent(userId)}/128/128`,
      banner_url: `https://picsum.photos/seed/mewtube-banner-${encodeURIComponent(userId)}/1600/300`,
      description: null,
      subscribers_count: 0,
      is_verified: false,
      created_at: new Date().toISOString(),
    }
    channels[userId] = channel
    writeStore('demo:userChannels', channels)
    return channel
  }

  async uploadToBucket(bucket: UploadBucket, _userId: string, file: File): Promise<string> {
    await wait(60)
    if (bucket === 'thumbnails') return compressImage(file)
    return URL.createObjectURL(file)
  }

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
      visibility: input.visibility ?? 'public',
      is_short: false,
    }
    const existing = readStore<Video[]>('demo:videos', [])
    writeStore('demo:videos', [video, ...existing])
    return video
  }
}
