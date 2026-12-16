# Upload feature (piece 3)

The data layer and storage are ready for uploads:

- `repository.createVideo(input: CreateVideoInput)` inserts a row into `videos` (Supabase) or `mewtube:demo:videos` (demo mode).
- Storage buckets and policies live in `supabase/storage.sql`:
  - `videos/{userId}/{videoId}.mp4`
  - `thumbnails/{userId}/{videoId}.jpg`
  - `avatars/{userId}/avatar.webp`
- The player can read the duration from any local `File` with a hidden `<video>` element before upload.

Add here in piece 3:

- `UploadPage` (route `/upload`, currently a coming-soon page): file picker, title/description/tags/category form, thumbnail picker, progress, publish
- Upload helpers (storage upload + `createVideo`) and validation (title length 1-120, category required)
- The "Create" button in the header and bottom navigation already links to `/upload`.
