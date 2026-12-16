-- =============================================================================
-- Mewtube storage buckets and policies
-- Run this after schema.sql.
--
-- Buckets:
--   avatars     public, 2 MB  images  -> path: {userId}/avatar.webp
--   thumbnails  public, 5 MB  images  -> path: {userId}/{videoId}.jpg
--   videos      public, 500 MB videos -> path: {userId}/{videoId}.mp4
--
-- Everyone can read files. Only signed-in users can upload, and only into a
-- folder named with their own user id (the first path segment).
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('thumbnails', 'thumbnails', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp']),
  ('videos', 'videos', true, 524288000,
    array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- -----------------------------------------------------------------------------
-- Public read access for the three media buckets
-- -----------------------------------------------------------------------------
drop policy if exists "Mewtube media is public" on storage.objects;
create policy "Mewtube media is public" on storage.objects
  for select using (bucket_id in ('avatars', 'thumbnails', 'videos'));

-- -----------------------------------------------------------------------------
-- avatars: users write only in their own folder
-- -----------------------------------------------------------------------------
drop policy if exists "Users upload their own avatar" on storage.objects;
create policy "Users upload their own avatar" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update their own avatar" on storage.objects;
create policy "Users update their own avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users delete their own avatar" on storage.objects;
create policy "Users delete their own avatar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- -----------------------------------------------------------------------------
-- thumbnails: users write only in their own folder
-- -----------------------------------------------------------------------------
drop policy if exists "Users upload their own thumbnails" on storage.objects;
create policy "Users upload their own thumbnails" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update their own thumbnails" on storage.objects;
create policy "Users update their own thumbnails" on storage.objects
  for update to authenticated
  using (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users delete their own thumbnails" on storage.objects;
create policy "Users delete their own thumbnails" on storage.objects
  for delete to authenticated
  using (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = auth.uid()::text);

-- -----------------------------------------------------------------------------
-- videos: users write only in their own folder
-- -----------------------------------------------------------------------------
drop policy if exists "Users upload their own videos" on storage.objects;
create policy "Users upload their own videos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update their own videos" on storage.objects;
create policy "Users update their own videos" on storage.objects
  for update to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users delete their own videos" on storage.objects;
create policy "Users delete their own videos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
