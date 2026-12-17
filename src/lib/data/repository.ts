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

export type CommentSort = 'top' | 'newest'

export type UploadBucket = 'videos' | 'thumbnails'

/**
 * The single data interface every page uses.
 *
 * Two implementations exist:
 *  - DemoRepository      bundled data + localStorage for user-created state (no env vars)
 *  - SupabaseRepository  real Postgres/Auth via Supabase JS
 *
 * Pages and hooks must import the `repository` from `@/lib/data`, never a
 * concrete class. Add new capabilities to this interface first.
 */
export interface AppRepository {
  readonly mode: AppMode

  /* ------------------------------- Catalog (public read) ------------------------------- */

  listCategories(): Promise<Category[]>
  /** Channels whose name, handle or description match the optional query, most subscribed first. */
  listChannels(query?: string): Promise<Channel[]>
  listVideos(query?: VideoQuery): Promise<VideoWithChannel[]>
  getVideo(id: string): Promise<VideoWithChannel | null>
  getVideosByIds(ids: string[]): Promise<VideoWithChannel[]>
  /** Same-category videos first, then popular fallbacks. Never includes `videoId`. */
  getRecommendedVideos(videoId: string, limit?: number): Promise<VideoWithChannel[]>
  getChannel(channelId: string): Promise<Channel | null>
  /** Look up a channel by handle. Accepts `@name` or `name`. */
  getChannelByHandle(handle: string): Promise<Channel | null>
  /** Vertical short videos, newest first. */
  listShorts(limit?: number): Promise<VideoWithChannel[]>
  updateChannel(channelId: string, input: UpdateChannelInput): Promise<Channel>

  /* ---------------------------------- Comments ---------------------------------- */

  /** Top-level comments plus replies. Replies have `parent_id` set. */
  listComments(videoId: string, sort?: CommentSort): Promise<Comment[]>
  addComment(input: CreateCommentInput): Promise<Comment>
  /** Returns the new state: true when the user now likes the comment. */
  toggleCommentLike(userId: string, commentId: string): Promise<boolean>
  getLikedCommentIds(userId: string, commentIds: string[]): Promise<string[]>

  /* ------------------------------ User reactions ------------------------------ */

  getUserReaction(userId: string, videoId: string): Promise<ReactionValue | null>
  /** Set a like (1), a dislike (-1) or clear the reaction (null). */
  setVideoReaction(userId: string, videoId: string, value: ReactionValue | null): Promise<void>

  /* ------------------------------ Subscriptions ------------------------------ */

  getSubscribedChannelIds(userId: string): Promise<string[]>
  setSubscription(userId: string, channelId: string, subscribed: boolean): Promise<void>
  /** Latest public videos from the channels this user follows. */
  listSubscriptionVideos(userId: string, limit?: number): Promise<VideoWithChannel[]>

  /* ------------------------------ Watch later / liked / history ------------------------------ */

  listWatchLater(userId: string): Promise<VideoWithChannel[]>
  /** Returns the new state: true when the video is now in Watch later. */
  toggleWatchLater(userId: string, videoId: string): Promise<boolean>
  listLikedVideos(userId: string): Promise<VideoWithChannel[]>
  listWatchHistory(userId: string, limit?: number): Promise<WatchHistoryItem[]>
  recordWatchHistory(userId: string, videoId: string, progressSeconds: number): Promise<void>
  removeWatchHistoryEntry(userId: string, videoId: string): Promise<void>
  clearWatchHistory(userId: string): Promise<void>

  /* --------------------------------- Playlists --------------------------------- */

  /** Custom playlists with item counts and video ids. */
  listPlaylists(userId: string): Promise<PlaylistSummary[]>
  /** Custom playlist by id, or the system playlist when id is `WL` or `LL`. */
  getPlaylist(playlistId: string): Promise<PlaylistWithVideos | null>
  createPlaylist(userId: string, input: CreatePlaylistInput): Promise<Playlist>
  updatePlaylist(playlistId: string, input: UpdatePlaylistInput): Promise<Playlist>
  deletePlaylist(playlistId: string): Promise<void>
  /** Adds a video to a custom playlist or a system playlist (`WL` / `LL`). */
  addToPlaylist(playlistId: string, videoId: string): Promise<void>
  removeFromPlaylist(playlistId: string, videoId: string): Promise<void>

  /* ------------------------------ Notifications ------------------------------ */

  listNotifications(userId: string): Promise<NotificationItem[]>
  markAllNotificationsRead(userId: string): Promise<void>

  /* --------------------------------- Upload / channel --------------------------------- */

  /** Returns the signed-in user's channel, creating it on first call. */
  ensureUserChannel(userId: string, displayName: string): Promise<Channel>
  /** Upload a file to storage and return its public URL. Demo mode returns a local URL. */
  uploadToBucket(bucket: UploadBucket, userId: string, file: File): Promise<string>
  createVideo(input: CreateVideoInput): Promise<Video>
}
