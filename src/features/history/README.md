# History feature (piece 4)

The data layer already records watch history and likes:

- `repository.recordWatchHistory(userId, videoId, progressSeconds)` is called by the watch page when a signed-in user opens a video.
- `repository.listWatchHistory(userId, limit)` returns history items with their video.
- `repository.listLikedVideos(userId)` returns liked videos.

Add here in piece 4:

- `useWatchHistory(userId)` hook
- History page at `/feed/history` (currently a coming-soon page): resume progress, remove single item, clear all
- Liked videos page at `/playlist?list=LL`
