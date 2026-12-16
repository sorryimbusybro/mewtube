/**
 * Video feature module.
 *
 * - Data hook: useVideos (used by Home, category feeds and search results)
 * - Presentational components live in src/components/video (VideoCard,
 *   VideoGrid, CategoryChips, VideoPlayer, UpNextList, DescriptionBox).
 * - Watch page logic lives in src/pages/WatchPage.tsx.
 */
export { useVideos } from './useVideos'
export type { UseVideosOptions, UseVideosResult } from './useVideos'
