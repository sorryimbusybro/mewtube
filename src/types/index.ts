/**
 * Core domain models for Mewtube.
 *
 * Field names match the Supabase table columns (snake_case) so rows from
 * PostgREST can be mapped to these types with little or no work.
 */

export type Theme = 'dark' | 'light'

/** `demo` runs fully in the browser with bundled data. `supabase` talks to a real project. */
export type AppMode = 'demo' | 'supabase'

/** 1 = like, -1 = dislike. */
export type ReactionValue = 1 | -1

export type PlaylistVisibility = 'public' | 'private' | 'unlisted'

/** Who can see an uploaded video. Missing on seeded rows means 'public'. */
export type VideoVisibility = 'public' | 'unlisted' | 'private'

/** `custom` = user playlist, `watch_later` / `liked` = system playlists (one per user). */
export type PlaylistKind = 'custom' | 'watch_later' | 'liked'

export type VideoSort = 'relevance' | 'newest' | 'views'

export interface Category {
  id: string
  name: string
  sort_order: number
}

/**
 * A channel is a public page that publishes videos.
 * In Supabase, seeded demo channels have `owner_id: null`; channels created
 * by real users point at their profile.
 */
export interface Channel {
  id: string
  owner_id?: string | null
  handle: string
  name: string
  avatar_url: string
  banner_url: string | null
  description: string | null
  subscribers_count: number
  is_verified: boolean
  created_at: string
}

export interface Video {
  id: string
  channel_id: string
  title: string
  description: string
  thumbnail_url: string
  video_url: string
  duration_seconds: number
  category_id: string
  tags: string[]
  views_count: number
  likes_count: number
  dislikes_count: number
  comments_count: number
  published_at: string
  created_at: string
  /** Vertical short video. Missing on seeded rows means false. */
  is_short?: boolean
  /** Video visibility. Missing on seeded rows means 'public'. */
  visibility?: VideoVisibility
}

/** A video joined with its channel. This is what pages render. */
export interface VideoWithChannel extends Video {
  channel: Channel
}

/** A signed-in user's profile. `id` equals `auth.users.id` in Supabase mode. */
export interface Profile {
  id: string
  email: string | null
  display_name: string
  handle: string
  avatar_url: string
  bio: string | null
  created_at: string
  updated_at: string
}

export interface Comment {
  id: string
  video_id: string
  author_id: string
  author_name: string
  author_avatar_url: string
  content: string
  likes_count: number
  parent_id: string | null
  created_at: string
}

export interface VideoReaction {
  user_id: string
  video_id: string
  value: ReactionValue
  created_at: string
}

export interface Subscription {
  subscriber_id: string
  channel_id: string
  notifications: boolean
  created_at: string
}

export interface Playlist {
  id: string
  user_id: string
  title: string
  description: string | null
  visibility: PlaylistVisibility
  kind: PlaylistKind
  created_at: string
  updated_at: string
}

export interface PlaylistItem {
  id: string
  playlist_id: string
  video_id: string
  position: number
  added_at: string
}

export interface WatchHistoryEntry {
  id: string
  user_id: string
  video_id: string
  progress_seconds: number
  watched_at: string
}

export interface WatchHistoryItem extends WatchHistoryEntry {
  video: VideoWithChannel
}

export interface PlaylistSummary extends Playlist {
  /** Number of videos in the playlist. */
  item_count: number
  /** Video ids in the playlist, newest first. Used by the save picker. */
  video_ids: string[]
}

export interface PlaylistWithVideos extends Playlist {
  videos: VideoWithChannel[]
}

export interface CreatePlaylistInput {
  title: string
  description?: string | null
  visibility?: PlaylistVisibility
}

export interface UpdatePlaylistInput {
  title?: string
  description?: string | null
  visibility?: PlaylistVisibility
}

export type NotificationKind = 'upload' | 'comment_like' | 'video_like'

export interface NotificationItem {
  id: string
  user_id: string
  kind: NotificationKind
  title: string
  body: string
  link: string
  thumbnail_url: string | null
  channel_name: string | null
  read: boolean
  created_at: string
}

/** The user object the UI works with. Demo users are local, Supabase users are real. */
export interface AuthUser {
  id: string
  email: string
  display_name: string
  avatar_url: string
  isDemo: boolean
}

/* ----------------------------- Query / input types ----------------------------- */

export interface VideoQuery {
  categoryId?: string
  channelId?: string
  /** Free-text search over title, description and tags. */
  query?: string
  sort?: VideoSort
  limit?: number
  offset?: number
  excludeVideoId?: string
  /** Include short videos in normal feeds. Default false. */
  includeShorts?: boolean
}

export interface CreateVideoInput {
  channelId: string
  title: string
  description: string
  thumbnailUrl: string
  videoUrl: string
  durationSeconds: number
  categoryId: string
  tags: string[]
  visibility?: VideoVisibility
}

export interface UpdateChannelInput {
  name?: string
  description?: string | null
  avatarUrl?: string
  bannerUrl?: string | null
}

export interface CreateCommentInput {
  videoId: string
  userId: string
  authorName: string
  authorAvatarUrl: string
  content: string
  parentId?: string | null
}

/** System playlist ids used by routes (`/playlist?list=WL`). */
export const SYSTEM_PLAYLIST_IDS = {
  watchLater: 'WL',
  liked: 'LL',
} as const
