# Playlists feature

Status: built.

- `PlaylistsPage` (`/playlists`, `/feed/playlists`): Watch later, Liked videos and custom playlists. Create, rename and delete custom playlists.
- `PlaylistDetailPage` (`/playlist?list=ID`, `/playlist/:playlistId`): items with remove and play all. System playlists use ids `WL` and `LL`.
- `PlaylistPicker.tsx`: dialog opened by Save on the watch page. Toggles Watch later and custom playlists, and can create a new playlist and add the video to it.
- Data: `listPlaylists`, `getPlaylist`, `createPlaylist`, `updatePlaylist`, `deletePlaylist`, `addToPlaylist`, `removeFromPlaylist`, `isInPlaylist` in the repository. Demo storage keys: `mewtube:demo:playlists`, `mewtube:demo:playlistItems:<playlistId>`.
