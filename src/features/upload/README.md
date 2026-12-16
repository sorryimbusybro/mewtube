# Upload feature

Status: built. The page lives in `src/pages/UploadPage.tsx` (route `/upload`), and the shared repository calls are `ensureUserChannel`, `uploadToBucket` and `createVideo`.

- Source: pick a local video file or paste a video URL.
- Fields: title, description, thumbnail (file or URL), category, visibility (Public / Unlisted / Private), tags.
- Demo mode: local video files become a temporary blob URL (same tab only); thumbnails are resized to JPEG data URLs and stored in localStorage; uploaded rows go to `mewtube:demo:videos`; the user channel goes to `mewtube:demo:userChannels`.
- Supabase mode: files upload to the `videos` and `thumbnails` buckets under `{userId}/...` (see `supabase/storage.sql`), then a public URL is saved through `createVideo`.
- The header Create button and bottom navigation link to `/upload`.
