-- =============================================================================
-- Mewtube database schema
-- Run this file first in the Supabase SQL Editor (or `supabase db reset`).
-- It is safe to run more than once.
--
-- Tables: profiles, categories, channels, videos, comments, likes,
--         comment_likes, subscriptions, playlists, playlist_items, watch_history,
--         notifications
-- Piece 3 additions are additive: running this file on an older project adds the
-- new columns, tables, triggers and policies without losing data.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Shared helpers
-- -----------------------------------------------------------------------------

-- Keeps `updated_at` fresh on every UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles (one row per auth user)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text not null default 'Mewtube user' check (char_length(display_name) between 1 and 60),
  handle text unique,
  avatar_url text not null default '',
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile automatically when a user signs up (auth.users insert).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, handle, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Mewtube user'
    ),
    '@user_' || substr(replace(new.id::text, '-', ''), 1, 8),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- categories
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id text primary key,
  name text not null,
  sort_order integer not null default 0
);

-- -----------------------------------------------------------------------------
-- channels (public pages that publish videos; seeded channels have owner_id null)
-- -----------------------------------------------------------------------------
create table if not exists public.channels (
  id text primary key,
  owner_id uuid references public.profiles (id) on delete set null,
  handle text not null unique,
  name text not null check (char_length(name) between 1 and 80),
  avatar_url text not null default '',
  banner_url text,
  description text,
  subscribers_count integer not null default 0 check (subscribers_count >= 0),
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists channels_owner_id_idx on public.channels (owner_id);

drop trigger if exists channels_set_updated_at on public.channels;
create trigger channels_set_updated_at
  before update on public.channels
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- videos
-- -----------------------------------------------------------------------------
create table if not exists public.videos (
  id text primary key default ('mq' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 9)),
  channel_id text not null references public.channels (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  thumbnail_url text not null default '',
  video_url text not null,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  category_id text not null default 'all' references public.categories (id),
  tags text[] not null default '{}',
  views_count bigint not null default 0 check (views_count >= 0),
  likes_count integer not null default 0 check (likes_count >= 0),
  dislikes_count integer not null default 0 check (dislikes_count >= 0),
  comments_count integer not null default 0 check (comments_count >= 0),
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  visibility text not null default 'public' check (visibility in ('public', 'unlisted', 'private')),
  is_short boolean not null default false
);

-- Piece 3 migrations for projects created before these columns existed.
alter table public.videos add column if not exists visibility text not null default 'public';
alter table public.videos add column if not exists is_short boolean not null default false;

create index if not exists videos_channel_id_idx on public.videos (channel_id);
create index if not exists videos_short_published_idx on public.videos (is_short, published_at desc);
create index if not exists videos_category_published_idx on public.videos (category_id, published_at desc);
create index if not exists videos_published_at_idx on public.videos (published_at desc);
create index if not exists videos_views_count_idx on public.videos (views_count desc);
create index if not exists videos_tags_idx on public.videos using gin (tags);
create index if not exists videos_title_search_idx
  on public.videos using gin (to_tsvector('simple', title || ' ' || description));

drop trigger if exists videos_set_updated_at on public.videos;
create trigger videos_set_updated_at
  before update on public.videos
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- comments (author name + avatar are snapshotted at write time)
-- -----------------------------------------------------------------------------
create table if not exists public.comments (
  id text primary key default ('c' || replace(gen_random_uuid()::text, '-', '')),
  video_id text not null references public.videos (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_name text not null default 'Mewtube user',
  author_avatar_url text not null default '',
  content text not null check (char_length(content) between 1 and 2000),
  likes_count integer not null default 0 check (likes_count >= 0),
  parent_id text references public.comments (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists comments_video_created_idx on public.comments (video_id, created_at desc);
create index if not exists comments_author_id_idx on public.comments (author_id);
create index if not exists comments_parent_id_idx on public.comments (parent_id);

drop trigger if exists comments_set_updated_at on public.comments;
create trigger comments_set_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- likes (value: 1 = like, -1 = dislike)
-- -----------------------------------------------------------------------------
create table if not exists public.likes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  video_id text not null references public.videos (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

create index if not exists likes_video_id_idx on public.likes (video_id);

-- -----------------------------------------------------------------------------
-- comment_likes (one like per user and comment)
-- -----------------------------------------------------------------------------
create table if not exists public.comment_likes (
  comment_id text not null references public.comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create index if not exists comment_likes_user_id_idx on public.comment_likes (user_id);

-- -----------------------------------------------------------------------------
-- notifications (per user inbox)
-- -----------------------------------------------------------------------------
create table if not exists public.notifications (
  id text primary key default ('n' || replace(gen_random_uuid()::text, '-', '')),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'upload' check (kind in ('upload', 'comment_like', 'video_like')),
  title text not null,
  body text not null default '',
  link text not null default '/',
  thumbnail_url text,
  channel_name text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx on public.notifications (user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- subscriptions
-- -----------------------------------------------------------------------------
create table if not exists public.subscriptions (
  subscriber_id uuid not null references public.profiles (id) on delete cascade,
  channel_id text not null references public.channels (id) on delete cascade,
  notifications boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (subscriber_id, channel_id)
);

create index if not exists subscriptions_channel_id_idx on public.subscriptions (channel_id);

-- -----------------------------------------------------------------------------
-- playlists + playlist_items
-- kind: 'custom' (user playlists), 'watch_later', 'liked' (one of each per user)
-- -----------------------------------------------------------------------------
create table if not exists public.playlists (
  id text primary key default ('pl' || replace(gen_random_uuid()::text, '-', '')),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text,
  visibility text not null default 'private' check (visibility in ('public', 'unlisted', 'private')),
  kind text not null default 'custom' check (kind in ('custom', 'watch_later', 'liked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists playlists_user_id_idx on public.playlists (user_id);
create unique index if not exists playlists_one_system_playlist_per_user
  on public.playlists (user_id, kind)
  where kind <> 'custom';

drop trigger if exists playlists_set_updated_at on public.playlists;
create trigger playlists_set_updated_at
  before update on public.playlists
  for each row execute function public.set_updated_at();

create table if not exists public.playlist_items (
  id text primary key default ('pli' || replace(gen_random_uuid()::text, '-', '')),
  playlist_id text not null references public.playlists (id) on delete cascade,
  video_id text not null references public.videos (id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  unique (playlist_id, video_id)
);

create index if not exists playlist_items_playlist_position_idx
  on public.playlist_items (playlist_id, position desc);
create index if not exists playlist_items_video_id_idx on public.playlist_items (video_id);

-- -----------------------------------------------------------------------------
-- watch_history (one row per user + video, updated as the user rewatches)
-- -----------------------------------------------------------------------------
create table if not exists public.watch_history (
  id text primary key default ('wh' || replace(gen_random_uuid()::text, '-', '')),
  user_id uuid not null references public.profiles (id) on delete cascade,
  video_id text not null references public.videos (id) on delete cascade,
  progress_seconds integer not null default 0 check (progress_seconds >= 0),
  watched_at timestamptz not null default now(),
  unique (user_id, video_id)
);

create index if not exists watch_history_user_watched_idx
  on public.watch_history (user_id, watched_at desc);

-- =============================================================================
-- Counter triggers
-- They adjust the stored counters by the delta, so seeded demo counts are kept.
-- =============================================================================

-- likes / dislikes counters on videos
create or replace function public.apply_like_delta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_video text;
  like_delta integer := 0;
  dislike_delta integer := 0;
begin
  if tg_op = 'INSERT' then
    target_video := new.video_id;
    like_delta := case when new.value = 1 then 1 else 0 end;
    dislike_delta := case when new.value = -1 then 1 else 0 end;
  elsif tg_op = 'UPDATE' then
    target_video := new.video_id;
    like_delta := (case when new.value = 1 then 1 else 0 end) - (case when old.value = 1 then 1 else 0 end);
    dislike_delta := (case when new.value = -1 then 1 else 0 end) - (case when old.value = -1 then 1 else 0 end);
  else
    target_video := old.video_id;
    like_delta := -(case when old.value = 1 then 1 else 0 end);
    dislike_delta := -(case when old.value = -1 then 1 else 0 end);
  end if;

  update public.videos
  set likes_count = greatest(0, likes_count + like_delta),
      dislikes_count = greatest(0, dislikes_count + dislike_delta)
  where id = target_video;

  return null;
end;
$$;

drop trigger if exists likes_apply_delta on public.likes;
create trigger likes_apply_delta
  after insert or update or delete on public.likes
  for each row execute function public.apply_like_delta();

-- comments counter on videos
create or replace function public.apply_comment_delta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.videos set comments_count = comments_count + 1 where id = new.video_id;
  elsif tg_op = 'DELETE' then
    update public.videos set comments_count = greatest(0, comments_count - 1) where id = old.video_id;
  end if;
  return null;
end;
$$;

drop trigger if exists comments_apply_delta on public.comments;
create trigger comments_apply_delta
  after insert or delete on public.comments
  for each row execute function public.apply_comment_delta();

-- comment likes counter on comments
create or replace function public.apply_comment_like_delta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.comments set likes_count = likes_count + 1 where id = new.comment_id;
  elsif tg_op = 'DELETE' then
    update public.comments set likes_count = greatest(0, likes_count - 1) where id = old.comment_id;
  end if;
  return null;
end;
$$;

drop trigger if exists comment_likes_apply_delta on public.comment_likes;
create trigger comment_likes_apply_delta
  after insert or delete on public.comment_likes
  for each row execute function public.apply_comment_like_delta();

-- notify subscribers when a channel publishes a public video
create or replace function public.notify_new_video()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  channel_name text;
begin
  if new.visibility <> 'public' or new.is_short then
    return null;
  end if;
  select name into channel_name from public.channels where id = new.channel_id;
  insert into public.notifications (user_id, kind, title, body, link, thumbnail_url, channel_name)
  select s.subscriber_id,
         'upload',
         coalesce(channel_name, 'A channel') || ' posted a new video',
         new.title,
         '/watch?v=' || new.id,
         new.thumbnail_url,
         channel_name
  from public.subscriptions s
  where s.channel_id = new.channel_id;
  return null;
end;
$$;

drop trigger if exists videos_notify_subscribers on public.videos;
create trigger videos_notify_subscribers
  after insert on public.videos
  for each row execute function public.notify_new_video();

-- notify a comment author when someone likes their comment
create or replace function public.notify_comment_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_author uuid;
  target_video text;
  liker_name text;
begin
  select author_id, video_id into target_author, target_video from public.comments where id = new.comment_id;
  if target_author is null or target_author = new.user_id then
    return null;
  end if;
  select coalesce(nullif(display_name, ''), 'Someone') into liker_name from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, kind, title, body, link, channel_name)
  values (
    target_author,
    'comment_like',
    coalesce(liker_name, 'Someone') || ' liked your comment',
    '',
    '/watch?v=' || target_video,
    null
  );
  return null;
end;
$$;

drop trigger if exists comment_likes_notify_author on public.comment_likes;
create trigger comment_likes_notify_author
  after insert on public.comment_likes
  for each row execute function public.notify_comment_like();

-- subscribers counter on channels
create or replace function public.apply_subscription_delta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.channels set subscribers_count = subscribers_count + 1 where id = new.channel_id;
  elsif tg_op = 'DELETE' then
    update public.channels set subscribers_count = greatest(0, subscribers_count - 1) where id = old.channel_id;
  end if;
  return null;
end;
$$;

drop trigger if exists subscriptions_apply_delta on public.subscriptions;
create trigger subscriptions_apply_delta
  after insert or delete on public.subscriptions
  for each row execute function public.apply_subscription_delta();

-- =============================================================================
-- Row Level Security
-- Public content (categories, channels, videos, comments, profiles) is readable
-- by everyone. User data is readable and writable only by its owner.
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.channels enable row level security;
alter table public.videos enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.subscriptions enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_items enable row level security;
alter table public.watch_history enable row level security;
alter table public.comment_likes enable row level security;
alter table public.notifications enable row level security;

-- profiles
drop policy if exists "Profiles are public" on public.profiles;
create policy "Profiles are public" on public.profiles
  for select using (true);

drop policy if exists "Users insert their own profile" on public.profiles;
create policy "Users insert their own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- categories (public read, managed by admins / SQL only)
drop policy if exists "Categories are public" on public.categories;
create policy "Categories are public" on public.categories
  for select using (true);

-- channels
drop policy if exists "Channels are public" on public.channels;
create policy "Channels are public" on public.channels
  for select using (true);

drop policy if exists "Users create their own channel" on public.channels;
create policy "Users create their own channel" on public.channels
  for insert to authenticated with check (auth.uid() = owner_id);

drop policy if exists "Owners update their channel" on public.channels;
create policy "Owners update their channel" on public.channels
  for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owners delete their channel" on public.channels;
create policy "Owners delete their channel" on public.channels
  for delete to authenticated using (auth.uid() = owner_id);

-- videos
drop policy if exists "Videos are public" on public.videos;
create policy "Videos are public" on public.videos
  for select using (
    visibility in ('public', 'unlisted')
    or exists (
      select 1 from public.channels c
      where c.id = channel_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "Channel owners publish videos" on public.videos;
create policy "Channel owners publish videos" on public.videos
  for insert to authenticated
  with check (
    exists (
      select 1 from public.channels c
      where c.id = channel_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "Channel owners update videos" on public.videos;
create policy "Channel owners update videos" on public.videos
  for update to authenticated
  using (
    exists (
      select 1 from public.channels c
      where c.id = channel_id and c.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.channels c
      where c.id = channel_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "Channel owners delete videos" on public.videos;
create policy "Channel owners delete videos" on public.videos
  for delete to authenticated
  using (
    exists (
      select 1 from public.channels c
      where c.id = channel_id and c.owner_id = auth.uid()
    )
  );

-- comments
drop policy if exists "Comments are public" on public.comments;
create policy "Comments are public" on public.comments
  for select using (true);

drop policy if exists "Users add their own comments" on public.comments;
create policy "Users add their own comments" on public.comments
  for insert to authenticated with check (auth.uid() = author_id);

drop policy if exists "Users update their own comments" on public.comments;
create policy "Users update their own comments" on public.comments
  for update to authenticated using (auth.uid() = author_id) with check (auth.uid() = author_id);

drop policy if exists "Users delete their own comments" on public.comments;
create policy "Users delete their own comments" on public.comments
  for delete to authenticated using (auth.uid() = author_id);

-- likes (private to the owner)
drop policy if exists "Users read their own likes" on public.likes;
create policy "Users read their own likes" on public.likes
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users add their own likes" on public.likes;
create policy "Users add their own likes" on public.likes
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users update their own likes" on public.likes;
create policy "Users update their own likes" on public.likes
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users delete their own likes" on public.likes;
create policy "Users delete their own likes" on public.likes
  for delete to authenticated using (auth.uid() = user_id);

-- subscriptions (private to the subscriber)
drop policy if exists "Users read their own subscriptions" on public.subscriptions;
create policy "Users read their own subscriptions" on public.subscriptions
  for select to authenticated using (auth.uid() = subscriber_id);

drop policy if exists "Users add their own subscriptions" on public.subscriptions;
create policy "Users add their own subscriptions" on public.subscriptions
  for insert to authenticated with check (auth.uid() = subscriber_id);

drop policy if exists "Users update their own subscriptions" on public.subscriptions;
create policy "Users update their own subscriptions" on public.subscriptions
  for update to authenticated using (auth.uid() = subscriber_id) with check (auth.uid() = subscriber_id);

drop policy if exists "Users delete their own subscriptions" on public.subscriptions;
create policy "Users delete their own subscriptions" on public.subscriptions
  for delete to authenticated using (auth.uid() = subscriber_id);

-- playlists (public playlists are readable by everyone, private ones only by the owner)
drop policy if exists "Playlists are readable when public or owned" on public.playlists;
create policy "Playlists are readable when public or owned" on public.playlists
  for select using (visibility = 'public' or auth.uid() = user_id);

drop policy if exists "Users create their own playlists" on public.playlists;
create policy "Users create their own playlists" on public.playlists
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users update their own playlists" on public.playlists;
create policy "Users update their own playlists" on public.playlists
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users delete their own playlists" on public.playlists;
create policy "Users delete their own playlists" on public.playlists
  for delete to authenticated using (auth.uid() = user_id);

-- playlist_items (follow the visibility of their playlist)
drop policy if exists "Playlist items follow playlist visibility" on public.playlist_items;
create policy "Playlist items follow playlist visibility" on public.playlist_items
  for select using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and (p.visibility = 'public' or p.user_id = auth.uid())
    )
  );

drop policy if exists "Users add items to their playlists" on public.playlist_items;
create policy "Users add items to their playlists" on public.playlist_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users update items in their playlists" on public.playlist_items;
create policy "Users update items in their playlists" on public.playlist_items
  for update to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users remove items from their playlists" on public.playlist_items;
create policy "Users remove items from their playlists" on public.playlist_items
  for delete to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

-- watch_history (private to the owner)
drop policy if exists "Users read their own history" on public.watch_history;
create policy "Users read their own history" on public.watch_history
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users add their own history" on public.watch_history;
create policy "Users add their own history" on public.watch_history
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users update their own history" on public.watch_history;
create policy "Users update their own history" on public.watch_history
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users delete their own history" on public.watch_history;
create policy "Users delete their own history" on public.watch_history
  for delete to authenticated using (auth.uid() = user_id);

-- comment_likes (private to the owner; counts live on comments.likes_count)
drop policy if exists "Users read their own comment likes" on public.comment_likes;
create policy "Users read their own comment likes" on public.comment_likes
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users add their own comment likes" on public.comment_likes;
create policy "Users add their own comment likes" on public.comment_likes
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users delete their own comment likes" on public.comment_likes;
create policy "Users delete their own comment likes" on public.comment_likes
  for delete to authenticated using (auth.uid() = user_id);

-- notifications (private to the owner; created by triggers)
drop policy if exists "Users read their own notifications" on public.notifications;
create policy "Users read their own notifications" on public.notifications
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users update their own notifications" on public.notifications;
create policy "Users update their own notifications" on public.notifications
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Table privileges (Supabase sets these by default; kept explicit for clarity).
-- Row Level Security above is what actually limits access.
-- -----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.categories, public.channels, public.videos, public.comments
  to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.channels, public.videos, public.comments to authenticated;
grant select, insert, update, delete on public.likes, public.subscriptions, public.playlists,
  public.playlist_items, public.watch_history to authenticated;
grant select, insert, delete on public.comment_likes to authenticated;
grant select, update on public.notifications to authenticated;
