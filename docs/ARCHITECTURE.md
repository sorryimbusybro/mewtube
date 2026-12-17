# Mewtube architecture

## 1. Overview

Mewtube is a single-page React app built with Vite. There is no server of our own. The browser talks directly to one of two data sources:

- **Demo mode (default):** `DemoRepository` serves bundled data from `src/data/demo.ts` and keeps user-created state in `localStorage`.
- **Supabase mode:** `SupabaseRepository` talks to a Supabase project with the anon key and Row Level Security. Auth uses Supabase Auth.

Everything above the repository (`pages`, `features`, `components`) is identical in both modes.

```
main.tsx
└─ App.tsx
   └─ AuthProvider            (demo session or Supabase session listener)
      └─ ToastProvider        (single snackbar)
         └─ BrowserRouter
            ├─ ScrollToTop
            └─ Routes
               └─ AppShell    (Header, Sidebar / MobileDrawer, MobileNav, <Outlet/>)
                  ├─ /                 HomePage
                  ├─ /results          ResultsPage
                  ├─ /watch            WatchPage
                  ├─ /shorts, /shorts/:id  ShortsPage
                  ├─ /upload           UploadPage
                  ├─ /signin, /signup  SignInPage, SignUpPage
                  ├─ /settings         SettingsPage
                  ├─ /channel/:channelId   ChannelPage
                  ├─ /@handle          ChannelView via HandleRoutePage
                  ├─ /history, /library, /playlists, /you, /notifications  dedicated pages
                  ├─ /playlist, /playlist/:playlistId  PlaylistDetailPage
                  ├─ /feed/:section    FeedPage (category feeds, subscriptions, you, history, playlists, notifications)
                  ├─ /coming-soon      ComingSoonPage (footer legal links via ?feature=...)
                  ├─ /reports, /help   ComingSoonPage presets
                  └─ *                 HandleRoutePage -> ChannelView for /@handle, else NotFoundPage
```

## 2. Routing map

| Route | Page | Status |
| --- | --- | --- |
| `/` | `HomePage` | Live: sticky 56px category/topic chip bar + width-driven auto-fill video grid (shorts excluded). The active chip is local state, not in the URL. Category chips filter by `category_id`; topic chips match title, description and tags. |
| `/results?search_query=...` | `ResultsPage` | Live: filter chips (All, Videos, Shorts, Channels, Playlists) and sort chips (Newest, Popular); 1100px video rows, Shorts cards, channel rows with Subscribe, playlist rows, summaries and query-specific empty states. Empty query shows a prompt. |
| `/watch?v=ID` | `WatchPage` | Live: YouTube-style two-column watch page with the custom player (center play, next, hover volume slider, settings popup with Autoplay/speed/quality/captions, miniplayer, theater, fullscreen), action pills, Share/Save/Download dialogs, description box with related strip, comments and filtered Up next. Missing id shows "This video isn't available". |
| `/shorts`, `/shorts/:id` | `ShortsPage` | Live: all slides mounted with preloaded scroll-snap video, no refetch on swipe and URL updates without remounting; keyboard Up/Down, desktop arrows, touch swipe, progress line, like/dislike, comments, mute and share. |
| `/channel/:channelId`, `/@handle` | `ChannelPage` / `HandleRoutePage` | Live: banner with neutral grey fallback, 80px/160px avatar, name/handle/subscribers/video count, Subscribe/Join/Bell, tabs Home / Videos / Shorts / Live / Playlists / Community / About. |
| `/upload` | `UploadPage` | Live: file or URL source, metadata, thumbnail, visibility. Signed out shows links to `/signin` and `/signup` with `?next=/upload`. |
| `/signin`, `/signup` | `SignInPage`, `SignUpPage` | Live: YouTube-style auth card. Demo sign in, email/password sign in, account creation, Supabase confirmation screen with resend, `?next=` redirect. Signed-in users see a continue/settings/sign-out card. |
| `/settings` | `SettingsPage` | Live: account profile edit, appearance (dark/light), playback defaults, notification preferences, Supabase connection state, reset demo data. |
| `/history`, `/feed/history` | `HistoryPage` | Live: remove one, clear all. |
| `/library` | `LibraryPage` | Live: shortcuts to history, playlists, watch later and liked videos. |
| `/playlists`, `/feed/playlists` | `PlaylistsPage` | Live: system playlists (Watch later, Liked videos) and custom playlists with create/rename/delete. |
| `/playlist`, `/playlist/:playlistId` | `PlaylistDetailPage` | Live: items with remove and play all (`list=WL\|LL\|customId`). |
| `/feed/subscriptions` | `SubscriptionsPage` | Live: latest videos from subscribed channels, channel chips, empty state. |
| `/you`, `/feed/you` | `YouPage` | Live: avatar, handle, tabs History / Playlists / Liked / Watch later / Your videos (`?tab=`). |
| `/notifications`, `/feed/notifications` | `NotificationsPage` | Live: list, mark all as read, header unread badge. |
| `/feed/trending`, `/feed/music`, ... | `FeedPage` | Live: category feeds (trending = all by views; others newest first per `CATEGORY_FEEDS`, now including live, fashion and podcasts). |
| `/reports`, `/help` | `ComingSoonPage` | Placeholder pages so the sidebar rows never dead-end. |
| anything else | `NotFoundPage` | 404-style empty state (`HandleRoutePage` sends `/@...` paths to the channel view). |

`ScrollToTop` scrolls to the top when the pathname or query changes. The mobile drawer closes on navigation.

Note: a static host must rewrite unknown paths to `/index.html` (SPA fallback). `vite dev` and `vite preview` already do this.

## 3. Data flow

```
Page / feature hook
   └─ repository (src/lib/data/index.ts)        <-- the only entry point
        ├─ DemoRepository      (mode = 'demo')
        └─ SupabaseRepository  (mode = 'supabase')
```

### Files

| File | Role |
| --- | --- |
| `src/lib/config.ts` | Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. `isSupabaseConfigured()` requires an `https://` URL and a key longer than 20 characters. Exports `appConfig` (`appName`, `mode`, url, key) and `isDemoMode`. |
| `src/lib/supabase/client.ts` | Creates the single Supabase client (`persistSession`, `autoRefreshToken`, `detectSessionInUrl`). `supabase` is `null` in demo mode; `getSupabaseClient()` throws a clear error if misused. |
| `src/lib/data/repository.ts` | The `AppRepository` interface (the contract). |
| `src/lib/data/demoRepository.ts` | Demo implementation. `wait(180)` ms simulates network latency so skeletons are visible. |
| `src/lib/data/supabaseRepository.ts` | Supabase implementation using PostgREST selects, upserts and RPC-free logic. |
| `src/lib/data/localStore.ts` | `readStore`, `writeStore`, `removeStore`, `clearDemoState`; prefixes keys with `mewtube:`. |
| `src/lib/data/index.ts` | Picks the implementation once: `export const repository = appConfig.mode === 'supabase' ? new SupabaseRepository() : new DemoRepository()`. |

### `AppRepository` methods

| Group | Methods |
| --- | --- |
| Catalog | `listCategories()`, `listChannels(query?)`, `listVideos(query?)`, `getVideo(id)`, `getVideosByIds(ids)`, `getRecommendedVideos(videoId, limit?)`, `getChannel(id)`, `getChannelByHandle(handle)`, `updateChannel(channelId, input)`, `ensureUserChannel(userId)` |
| Comments | `listComments(videoId, sort?: CommentSort)`, `addComment(input)`, `getUserCommentLikes(userId, videoId)`, `setCommentLike(userId, commentId, liked)` |
| Reactions | `getUserReaction(userId, videoId)`, `setVideoReaction(userId, videoId, value \| null)` |
| Subscriptions | `getSubscribedChannelIds(userId)`, `setSubscription(userId, channelId, subscribed)`, `listSubscriptionVideos(userId, options?)` |
| Library | `listWatchLater(userId)`, `toggleWatchLater(userId, videoId)`, `listLikedVideos(userId)`, `listWatchHistory(userId, limit?)`, `recordWatchHistory(userId, videoId, progressSeconds)`, `removeWatchHistory(userId, videoId)`, `clearWatchHistory(userId)` |
| Playlists | `listPlaylists(userId)`, `getPlaylist(playlistId, userId?)`, `createPlaylist(input)`, `updatePlaylist(input)`, `deletePlaylist(playlistId, userId)`, `addToPlaylist(playlistId, videoId)`, `removeFromPlaylist(playlistId, videoId)`, `isInPlaylist(playlistId, videoId)` |
| Notifications | `listNotifications(userId)`, `getUnreadNotificationCount(userId)`, `markNotificationRead(userId, notificationId)`, `markAllNotificationsRead(userId)` |
| Upload | `createVideo(input)`, `uploadToBucket(bucket, userId, file, onProgress?)` |

`VideoQuery`: `{ categoryId?, channelId?, query?, sort?: 'relevance' | 'newest' | 'views', limit?, offset?, excludeVideoId?, includeShorts?, includeAll? }` (`includeAll` is cast in owner-only queries to bypass the public visibility filter).

### DemoRepository behavior

- Catalog: `DEMO_VIDEOS` joined with `DEMO_CHANNELS`, plus uploaded videos from `mewtube:demo:videos`. Like/dislike deltas from `mewtube:demo:videoDeltas` are applied; comment counts add user comments.
- Search: case-insensitive, every whitespace-separated term must appear in title, description, tags, channel name or category.
- `listChannels(text?)`: case-insensitive match over name, handle and description, sorted by subscriber count (highest first). Used by the Channels results filter; the sidebar resolves subscribed channels with `getSubscribedChannelIds` + `getChannel`.
- Recommendations: same category first (by views), then the rest by views, never the current video and never a Short. The watch page also filters Shorts out defensively so Up next only shows horizontal cards.
- Channel banners: `DEMO_CHANNELS` have `banner_url: null`; `ChannelPage` renders a neutral token gradient fallback instead of random bright photos (a real banner image gets a dark overlay gradient).
- User state is stored per user id (`demo-user-0001` for the demo viewer, `demo-<email>` for email sign-ins).
- `toggleWatchLater` prepends the video id and returns the new state. System playlists use ids `WL` (Watch later) and `LL` (Liked videos); their items are derived from watch later and liked video ids.
- `recordWatchHistory` keeps one entry per video (max 100), newest first, with a snapshot of the video.
- Playlists and their items are stored in `mewtube:demo:playlists` and `mewtube:demo:playlistItems:<playlistId>`.
- Visibility: `listVideos` returns public non-short videos by default; owner queries pass `includeAll`. Shorts are returned when `includeShorts` is set.
- Uploads: uploaded videos live in `mewtube:demo:videos`; user channels in `mewtube:demo:userChannels`; `uploadToBucket` returns an object URL in demo mode. The upload page does not revoke that URL on navigation, so the new video plays in the same tab. After a reload the blob URL is dead and `VideoPlayer` shows a clear "local demo upload is no longer available" overlay instead of a generic error.
- Comment likes live in `mewtube:demo:commentLikes:<userId>` with count deltas in `mewtube:demo:commentDeltas`.
- Notifications are seeded on first read from `DEMO_NOTIFICATIONS` into `mewtube:demo:notifications:<userId>`.

### SupabaseRepository behavior

- Joins: `videos` select `*, channel:channels(*)`; playlist items, likes and history select `video:videos(*, channel:channels(*))`.
- Search: `title.ilike.%q%` OR `description.ilike.%q%` after stripping PostgREST filter characters. Tag and channel-name search are not included in Supabase mode yet (demo mode searches them).
- Watch later is a `playlists` row with `kind = 'watch_later'`, created on first use, ordered by `position desc`.
- Counters (`likes_count`, `dislikes_count`, `comments_count`, `subscribers_count`) are maintained by database triggers as deltas, so seeded demo counts stay intact.
- Comments store `author_name` and `author_avatar_url` snapshots so reads need no join. Comment likes use the `comment_likes` table.
- Notifications come from the `notifications` table, filled by triggers on new public videos and comment likes.
- Uploads go to the `videos` and `thumbnails` storage buckets under `{userId}/...`, then a public URL is saved through `createVideo`.

## 4. State management

No global state library. State lives where it is used:

| State | Where | Persistence |
| --- | --- | --- |
| Auth session | `AuthProvider` (`features/auth/AuthProvider.tsx`, context in `auth-context.ts`) | Supabase session or `mewtube:demo:session` |
| Theme | `useTheme()` in `Header` | `html.light` / `html.dark` + `mewtube:theme` |
| Sidebar collapsed | `AppShell` | `mewtube:ui:sidebar-collapsed` |
| Mobile drawer open | `AppShell` | none |
| Autoplay | `WatchPage`, `SettingsPage` | `mewtube:ui:autoplay` (default on) |
| Default playback speed | `SettingsPage` -> `VideoPlayer` | `mewtube:ui:playbackRate` (default 1) |
| Notification preferences | `SettingsPage` | `mewtube:ui:notifications` (subscriptions/comments/email booleans) |
| Queue | `WatchPage` + `features/videos/prefs.ts` | `mewtube:ui:queue` (`mewtube:queue-changed` window event) |
| Hidden videos / channels | `VideoGrid` / `ResultsPage` + prefs | `mewtube:ui:hidden`, `mewtube:ui:hidden-channels` (reload after change; current view updates immediately) |
| Watch progress bar | `useWatchProgress()` in VideoGrid and ResultsPage | via `listWatchHistory` |
| Sidebar channel data | `Sidebar` effect (user channel + subscribed channels) | via `ensureUserChannel`, `getSubscribedChannelIds`, `getChannel`; refreshes on navigation |
| Notifications badge | `Header` | via repository; refreshes on `mewtube:notifications-changed` and route change |
| Custom playlists, history, subscriptions, uploads | feature pages | via repository |
| Theater mode | `WatchPage` | none (resets on navigation) |
| Active home category | `HomePage` | none |
| Video lists | `useVideos(query, options)` in `features/videos/useVideos.ts` | none; queries are compared with `JSON.stringify` so inline objects do not re-fetch |
| Search | `useVideoSearch(query)` in `features/search` (wraps `useVideos`) | URL `search_query` |
| Watch page data | `WatchPage` effects (`getVideo` then `getRecommendedVideos`) | none |
| Player state | `VideoPlayer` refs + state | none |
| Comments | `CommentsSection` | via repository |
| Toasts | `ToastProvider` | none |

All data effects use a `cancelled` flag in their cleanup to ignore late responses (important with React StrictMode double effects in development).

## 5. Auth model

`AuthContextValue` (`features/auth/auth-context.ts`): `user: AuthUser | null`, `initializing`, `mode`, `isDemo`, `signIn(email, password)`, `signUp(email, password, displayName?)`, `signInDemo()`, `signOut()`, `updateProfile({ displayName?, avatarUrl? })`, `resendConfirmation(email)`.

`AuthUser = { id, email, display_name, avatar_url, isDemo }`.

- **Demo mode:** sessions live in localStorage. `signInDemo()` signs in the bundled `DEMO_USER` (`demo-user-0001`, "Demo Viewer"). `signIn` / `signUp` accept any email (no password check) and create a local user `demo-<email>` with a display name derived from the email. `signOut()` clears the session.
- **Supabase mode:** `getSession()` restores the session on load (`initializing` is true until then). `onAuthStateChange` keeps `user` in sync. `signIn` calls `signInWithPassword`, `signUp` passes `display_name` in user metadata and `emailRedirectTo = window.location.origin`, `signOut` calls `supabase.auth.signOut()`. The `profiles` row is created by the `on_auth_user_created` trigger on `auth.users`.
- `updateProfile` in demo mode updates the stored local user. In Supabase mode it calls `auth.updateUser({ data })` and best-effort updates the matching `profiles` row.
- UI: signed out, `AuthMenu` renders a "Sign in" link to `/signin`. Signed in, it renders the avatar button and a menu with Your page, Settings and Sign out. The sign-in and sign-up pages live in `src/pages/SignInPage.tsx` and `src/pages/SignUpPage.tsx`, with shared card/input pieces in `src/features/auth/AuthCard.tsx` and helpers in `auth-form.ts`.

Signed-in-only behavior on the watch page: reactions, subscriptions, watch later, watch history and adding comments. Signed out, these controls show a toast asking the user to sign in.

## 6. Database schema overview (Supabase)

Full definitions, indexes, triggers and RLS policies are in `supabase/schema.sql`.

| Table | Key columns | Notes |
| --- | --- | --- |
| `profiles` | `id uuid PK` -> `auth.users(id)` | `email`, `display_name`, `handle` (unique), `avatar_url`, `bio`, `created_at`, `updated_at`. Auto-created by trigger `on_auth_user_created`. |
| `categories` | `id text PK` | `name`, `sort_order`. Public read, managed by SQL. |
| `channels` | `id text PK` | `owner_id` -> `profiles(id)` (null for seeded channels), `handle` unique, `name`, `avatar_url`, `banner_url`, `description`, `subscribers_count`, `is_verified`. |
| `videos` | `id text PK` (default `mq` + 9 hex chars) | `channel_id`, `title`, `description`, `thumbnail_url`, `video_url`, `duration_seconds`, `category_id`, `tags text[]`, `views_count`, `likes_count`, `dislikes_count`, `comments_count`, `published_at`, `visibility` (`public`/`unlisted`/`private`, default `public`), `is_short boolean` (default `false`). Indexes on channel, category+published, published, views, tags (GIN), full-text title/description (GIN), and short+published. |
| `comments` | `id text PK` | `video_id`, `author_id` -> `profiles(id)` (null for seeded commenters), `author_name`, `author_avatar_url`, `content` (1-2000 chars), `likes_count`, `parent_id` -> `comments(id)` for future threads. |
| `likes` | PK `(user_id, video_id)` | `value smallint` in (-1, 1). |
| `comment_likes` | PK `(user_id, comment_id)` | Owner-only rows; trigger updates `comments.likes_count`. |
| `notifications` | `id text PK` | `user_id`, `kind` (`upload`/`comment_like`/`video_like`), `title`, `body`, `video_id`, `actor_name`, `actor_avatar_url`, `read`, `created_at`. |
| `subscriptions` | PK `(subscriber_id, channel_id)` | `notifications boolean`. |
| `playlists` | `id text PK` | `user_id`, `title`, `description`, `visibility` (`public`/`unlisted`/`private`), `kind` (`custom`/`watch_later`/`liked`). Partial unique index: one system playlist per user and kind. |
| `playlist_items` | `id text PK` | `playlist_id`, `video_id`, `position`, unique `(playlist_id, video_id)`. |
| `watch_history` | `id text PK` | `user_id`, `video_id`, `progress_seconds`, `watched_at`, unique `(user_id, video_id)`. |

Triggers:

- `set_updated_at()` on `profiles`, `channels`, `videos`, `comments`, `playlists`.
- `handle_new_user()` on `auth.users` insert -> creates a profile.
- `apply_like_delta()` on `likes` insert/update/delete -> adjusts `videos.likes_count` / `dislikes_count`.
- `apply_comment_delta()` on `comments` insert/delete -> adjusts `videos.comments_count`.
- `apply_subscription_delta()` on `subscriptions` insert/delete -> adjusts `channels.subscribers_count`.
- `apply_comment_like_delta()` on `comment_likes` insert/delete -> adjusts `comments.likes_count`.
- `notify_new_video()` on `videos` insert -> adds `notifications` rows for subscribers when the video is public and not a short (`videos_notify_subscribers`).
- `notify_comment_like()` on `comment_likes` insert -> notifies the comment author (`comment_likes_notify_author`).

RLS summary:

- Public read (`select using (true)`): `profiles`, `categories`, `channels`, `videos`, `comments`.
- Owner-only write on those: profiles (own row), channels (owner), videos (owner of the channel), comments (author).
- `videos` select policy: `visibility = 'public'` OR `visibility = 'unlisted'` OR the viewer owns the channel.
- Private to the owner (`auth.uid() = ...`) for both read and write: `likes`, `comment_likes`, `subscriptions`, `watch_history`, `notifications`.
- Playlists: readable when `visibility = 'public'` or owned; writable by the owner. `playlist_items` follow the visibility/ownership of their playlist.

Storage buckets (`supabase/storage.sql`): `avatars` (2 MB images), `thumbnails` (5 MB images), `videos` (500 MB MP4/WebM/MOV). Public read; signed-in users can write only inside a folder named with their own user id (`{userId}/...`).

## 7. Demo seed data and `seed.sql`

`src/data/demo.ts` is the source of truth for demo mode: 14 categories (ordered for the home chips; the `tech` id displays as "Technology"), 10 channels, 29 videos + 5 Shorts, 18 comments (two are replies on the first video), 11 seeded notifications (10 unread, so the header badge shows `9+`), and `DEMO_USER`. `scripts/generate-seed.mjs` bundles that file with esbuild and writes `supabase/seed.sql` (categories, channels, videos with `visibility` and `is_short`, comments) using the same ids. Relative dates are stored as `now() - interval 'N days'`, and seeded videos keep their demo counters.

Run `npm run seed:generate` after changing demo data. Seeded channels and comments have `owner_id` / `author_id` set to `null` because they are not auth users.

## 8. Build and tooling

- Vite config (`vite.config.ts`): React and Tailwind v4 plugins, `@` alias, `base: process.env.VITE_BASE ?? '/'` (GitHub Pages builds with `/mewtube/`), dev server on `0.0.0.0:3000`, preview on `4173`, and `manualChunks` splitting `react` (react, react-dom, react-router-dom) and `supabase` (@supabase/supabase-js) from the app chunk. `App.tsx` passes `basename={import.meta.env.BASE_URL}` to `BrowserRouter`. Share links use `src/lib/url.ts` (`appUrl`) so they keep the base path.
- GitHub Pages: `.github/workflows/deploy.yml` runs typecheck, builds with `--base=/mewtube/`, copies `index.html` to `404.html` for SPA fallback, and deploys on every push to `main`.
- TypeScript project references: `tsconfig.app.json` (src, DOM libs, strict, `verbatimModuleSyntax`, `erasableSyntaxOnly`) and `tsconfig.node.json` (vite config, eslint config).
- ESLint flat config (`eslint.config.js`): `@eslint/js` recommended, `typescript-eslint` recommended, `react-hooks` recommended, `react-refresh` (warn only for files that export non-components; context files are kept separate from components).
- PWA: `public/manifest.webmanifest` (name/short_name "Mewtube", standalone, `theme_color` `#0f0f0f`, SVG icon) and `public/favicon.svg`. No service worker yet (piece 4).

## 9. Still open

- **UI clone piece 3:** upload and the remaining pages, final QA, optional Supabase setup. (UI clone piece 2 — Shorts, chips/buttons, watch page and channel pages — is done.)
- **PWA service worker, offline shell, accessibility and performance pass.**
- Forgot-password / reset-password flow, avatar file upload to the `avatars` bucket, and profile bio editing.
- Captions and video quality are placeholders; download is intentionally not implemented.
