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
  listVideos(query?: VideoQuery): Promise<VideoWithChannel[]>
  getVideo(id: string): Promise<VideoWithChannel | null>
  getVideosByIds(ids: string[]): Promise<VideoWithChannel[]>
  /** Same-category videos first, then popular fallbacks. Never includes `videoId`. */
  getRecommendedVideos(videoId: string, limit?: number): Promise<VideoWithChannel[]>
  getChannel(channelId: string): Promise<Channel | null>

  /* ---------------------------------- Comments ---------------------------------- */

  listComments(videoId: string): Promise<Comment[]>
  addComment(input: CreateCommentInput): Promise<Comment>

  /* ------------------------------ User reactions ------------------------------ */

  getUserReaction(userId: string, videoId: string): Promise<ReactionValue | null>
  /** Set a like (1), a dislike (-1) or clear the reaction (null). */
  setVideoReaction(userId: string, videoId: string, value: ReactionValue | null): Promise<void>

  /* ------------------------------ Subscriptions ------------------------------ */

  getSubscribedChannelIds(userId: string): Promise<string[]>
  setSubscription(userId: string, channelId: string, subscribed: boolean): Promise<void>

  /* ------------------------------ Watch later / liked / history ------------------------------ */

  listWatchLater(userId: string): Promise<VideoWithChannel[]>
  /** Returns the new state: true when the video is now in Watch later. */
  toggleWatchLater(userId: string, videoId: string): Promise<boolean>
  listLikedVideos(userId: string): Promise<VideoWithChannel[]>
  listWatchHistory(userId: string, limit?: number): Promise<WatchHistoryItem[]>
  recordWatchHistory(userId: string, videoId: string, progressSeconds: number): Promise<void>

  /* ---------------------------------- Upload (piece 3) ---------------------------------- */

  createVideo(input: CreateVideoInput): Promise<Video>
}
