# Playlists feature (piece 4)

The data layer already supports playlists:

- `repository.listWatchLater(userId)` / `repository.toggleWatchLater(userId, videoId)`
- `repository.listLikedVideos(userId)`
- Tables: `playlists`, `playlist_items` (system playlists use `kind = 'watch_later' | 'liked'`)

Add here in piece 4:

- `usePlaylists(userId)` hook
- `PlaylistPage` (route `/playlist?list=ID`, where `WL` = Watch later and `LL` = Liked videos)
- "Save to playlist" dialog used by the watch page Save button
