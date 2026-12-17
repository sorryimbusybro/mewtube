# Mewtube roadmap

Mewtube is built in four pieces. Each piece must leave the app working in demo mode and with Supabase, with `npm run build`, `npm run typecheck` and `npm run lint` passing.

## Piece 1 — Foundation (done)

- Project scaffold: React 19 + Vite + TypeScript + Tailwind CSS v4 + React Router + lucide-react + Supabase JS, with the folder structure described in `AGENTS.md`.
- Design system: dark theme by default and a light theme, CSS variables and Tailwind tokens, Roboto-like font stack, custom Mewtube logo (cat-eared play badge + wordmark), favicon and PWA manifest.
- App shell: sticky 56px header, 240px sidebar with a 72px icon rail, mobile bottom navigation, slide-over drawer, category chips, scrollbar, focus and hover states.
- Home feed: 14 category chips, 1/2/3/4-column responsive video grid, skeletons, empty and error states, card hover quick actions.
- Search: header search pill (clear button, search button, mic), `/results?search_query=...` results page with a mobile search bar, result count and empty state.
- Watch page: `/watch?v=ID` with the custom HTML5 player (play/pause, progress with buffering and hover time, volume/mute, playback speed, captions placeholder, theater, fullscreen, keyboard shortcuts), title, like/dislike, share/save/download, channel row with subscribe, expandable description, comments (read + add), Up next with autoplay toggle.
- Demo data: 29 videos across 14 categories, 10 channels, 16 comments, a demo user, working public sample MP4s, picsum thumbnails.
- Data layer: `AppRepository` interface with `DemoRepository` (localStorage for user state) and `SupabaseRepository`; app config with automatic demo mode detection; auth context with demo and Supabase sessions.
- Supabase SQL: `schema.sql` (10 tables, indexes, updated_at triggers, counter triggers, RLS policies, new-user profile trigger), `storage.sql` (3 buckets with policies), `seed.sql` (generated from demo data).
- Docs: README, AGENTS, DESIGN, ARCHITECTURE, ROADMAP, SUPABASE.
- Local git repository with an initial commit. No remote yet.

Known limits in piece 1 (on purpose):

- Channel pages, Shorts, Upload, History, Playlists, Subscriptions feed, You and Notifications are placeholder pages.
- "Add to queue", card overflow menu, "Download", comment sort, comment likes and replies show a toast.
- Captions are a placeholder message; quality is a fixed sample label.
- No pagination or infinite scroll; lists are capped (48 in feeds, 12 recommendations).
- No service worker; the manifest is basic.
- Supabase search covers title and description only (demo mode also searches tags and channel names).

## Piece 3/4 library update (done — current build)

Done in this update:

- Channel pages at `/@handle` and `/channel/:id` with banner, avatar, verified badge, subscriber count, Subscribe, and tabs Home / Videos / Shorts / About.
- Upload page at `/upload` (file or URL, title, description, thumbnail, category, visibility, tags) with demo localStorage storage and Supabase bucket upload, plus `ensureUserChannel`.
- History at `/history` and `/feed/history` with remove-one and clear-all.
- Library at `/library`, Playlists at `/playlists`, playlist detail at `/playlist?list=ID` (`WL`, `LL`, custom), save picker on the watch page with create/rename/delete/add/remove.
- Subscriptions feed at `/feed/subscriptions`, You page at `/feed/you` and `/you`, Notifications at `/notifications` with unread header badge and mark all as read.
- Shorts at `/shorts` and `/shorts/:id` with five portrait demo clips, scroll snap, arrows, like, comment link and share.
- Real behaviors: Add to queue with a queue panel and auto-next, card overflow menu (save, queue, share, not interested, report), Download message, comment sort (Top/Newest), comment likes and one level of replies.
- Repository methods, DemoRepository and SupabaseRepository extended; `schema.sql` adds `videos.visibility`, `videos.is_short`, `comment_likes`, `notifications` and related triggers/policies; `seed.sql` regenerated with 34 videos (29 + 5 Shorts).

Still limited in this build:

- Captions and quality are placeholders; download is not available.
- Demo uploads with a local file play only in the same tab (blob URL). After a reload the watch page shows a clear message; thumbnails are compressed data URLs in localStorage.
- Comment replies are one level deep; comment dislikes are not stored.
- No pagination or infinite scroll; lists are capped.
- Service worker/PWA offline shell and accessibility/performance pass are still open.

## Piece 2 — Auth screens (done)

Done in the final piece:

- `/signin` and `/signup` pages (email + password, display name on sign up) styled like a Google/YouTube account card, with `?next=` redirect back to the page that asked for sign in.
- Email confirmation screen with resend in Supabase mode.
- Header "Sign in" link goes to `/signin`; the signed-in avatar menu has Your page, Settings and Sign out.
- Settings page at `/settings` with account profile edit (display name, avatar URL), appearance, playback, notifications, Supabase connection state and demo data reset.
- Demo mode: "Demo sign in" on both pages, demo account creation in localStorage, and reset from Settings.

Original plan (all done except a separate reset-password page):

- `/signin` and `/signup` pages (email + password, display name on sign up), styled like the rest of the app.
- Forgot password (reset email + `/reset-password` page using `detectSessionInUrl`) — still open.
- Signed-in account page or menu with profile edit (display name, handle, avatar upload to the `avatars` bucket, bio) — display name and avatar URL are editable in Settings; avatar file upload and bio are still open.
- Tests/QA ids for all auth controls and docs — done.

## Piece 3 — Upload, comments, likes

- `/upload` page: drag and drop or pick a video file, read duration locally, pick thumbnail (or capture a frame), title/description/tags/category, progress bar, publish.
- Storage upload helpers for `videos/{userId}/...`, `thumbnails/{userId}/...`, then `repository.createVideo`.
- Ensure a channel exists for the signed-in user (create on first upload with `owner_id = auth.user.id`) and add a repository method for it.
- Comments polish: threaded replies (`parent_id`), edit/delete own comments, comment likes (new table + RLS + trigger), sort options, "edited" marker.
- Like/dislike: finish optimistic counts, pressed states and error rollback on the watch page and cards.
- Watch history: record real progress from the player and resume from `progress_seconds`.
- Docs and seed updated.

## Piece 4 — Channels, library, settings, PWA

- Channel pages `/channel/:id`: banner, avatar, name, handle, subscriber count, Subscribe button, tabs (Home / Videos / About), video grid.
- Subscriptions: `/feed/subscriptions` feed of subscribed channels, subscription management list, simple notifications page.
- Library: `/feed/history` (grouped by day, remove item, clear all), `/feed/playlists` (user playlists, create/rename/delete), `/playlist?list=ID` with `WL` (Watch later) and `LL` (Liked videos), "Save to playlist" dialog.
- `/feed/you` overview page.
- Settings page: theme, autoplay default, playback speed default, notification preferences, Supabase connection state, reset demo data — done.
- PWA: service worker, offline shell, install prompt, proper 192/512 PNG icons and maskable icon, apple-touch-icon.
- Accessibility pass: keyboard navigation, focus trap in menus and drawer, screen reader labels.
- Performance: route-level code splitting, image `srcset`/size hints, lazy sections.
- Push the local repository to GitHub (only when asked) and add a deploy workflow that works with demo mode and with Supabase env vars.

## Out of scope

- Live streaming, Shorts creation, monetization, paid services, a custom backend server.
