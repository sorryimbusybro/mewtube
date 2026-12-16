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
                  ├─ /feed/:section    FeedPage (category feeds) | ComingSoonPage
                  ├─ /playlist         ComingSoonPage (Watch later / Liked videos)
                  ├─ /shorts           ComingSoonPage
                  ├─ /upload           ComingSoonPage
                  ├─ /channel/:id      ComingSoonPage
                  └─ *                 NotFoundPage
```

## 2. Routing map

| Route | Page | Status in piece 1 |
| --- | --- | --- |
| `/` | `HomePage` | Live: category chips + video grid. Category is local state, not in the URL. |
| `/results?search_query=...` | `ResultsPage` | Live: search results grid. Empty query shows a prompt; no match shows an empty state. |
| `/watch?v=ID` | `WatchPage` | Live: player, info, actions, description, comments, Up next. Missing id shows "This video isn't available". |
| `/feed/trending` | `FeedPage` | Live: all videos sorted by views. |
| `/feed/music`, `/feed/gaming`, `/feed/news`, `/feed/sports`, `/feed/learning` | `FeedPage` | Live: category feeds (newest first). Mapping in `CATEGORY_FEEDS` in `navItems.ts`. |
| `/feed/subscriptions`, `/feed/you`, `/feed/history`, `/feed/playlists`, `/feed/notifications` | `ComingSoonPage` | Placeholder with title, description and Back to Home. |
| `/shorts`, `/upload`, `/channel/:channelId`, `/playlist?list=WL\|LL` | `ComingSoonPage` | Placeholder. Watch later and Liked videos get their own copy. |
| anything else | `NotFoundPage` | 404-style empty state. |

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
| Catalog | `listCategories()`, `listVideos(query?)`, `getVideo(id)`, `getVideosByIds(ids)`, `getRecommendedVideos(videoId, limit?)`, `getChannel(id)` |
| Comments | `listComments(videoId)`, `addComment(input)` |
| Reactions | `getUserReaction(userId, videoId)`, `setVideoReaction(userId, videoId, value \| null)` |
| Subscriptions | `getSubscribedChannelIds(userId)`, `setSubscription(userId, channelId, subscribed)` |
| Library | `listWatchLater(userId)`, `toggleWatchLater(userId, videoId)`, `listLikedVideos(userId)`, `listWatchHistory(userId, limit?)`, `recordWatchHistory(userId, videoId, progressSeconds)` |
| Upload | `createVideo(input)` |

`VideoQuery`: `{ categoryId?, channelId?, query?, sort?: 'relevance' | 'newest' | 'views', limit?, offset?, excludeVideoId? }`.

### DemoRepository behavior

- Catalog: `DEMO_VIDEOS` joined with `DEMO_CHANNELS`, plus uploaded videos from `mewtube:demo:videos`. Like/dislike deltas from `mewtube:demo:videoDeltas` are applied; comment counts add user comments.
- Search: case-insensitive, every whitespace-separated term must appear in title, description, tags, channel name or category.
- Recommendations: same category first (by views), then the rest by views, never the current video.
- User state is stored per user id (`demo-user-0001` for the demo viewer, `demo-<email>` for email sign-ins).
- `toggleWatchLater` prepends the video id and returns the new state.
- `recordWatchHistory` keeps one entry per video (max 100), newest first, with a snapshot of the video.

### SupabaseRepository behavior

- Joins: `videos` select `*, channel:channels(*)`; playlist items, likes and history select `video:videos(*, channel:channels(*))`.
- Search: `title.ilike.%q%` OR `description.ilike.%q%` after stripping PostgREST filter characters. Tag and channel-name search are not included in Supabase mode yet (demo mode searches them).
- Watch later is a `playlists` row with `kind = 'watch_later'`, created on first use, ordered by `position desc`.
- Counters (`likes_count`, `dislikes_count`, `comments_count`, `subscribers_count`) are maintained by database triggers as deltas, so seeded demo counts stay intact.
- Comments store `author_name` and `author_avatar_url` snapshots so reads need no join.

## 4. State management

No global state library. State lives where it is used:

| State | Where | Persistence |
| --- | --- | --- |
| Auth session | `AuthProvider` (`features/auth/AuthProvider.tsx`, context in `auth-context.ts`) | Supabase session or `mewtube:demo:session` |
| Theme | `useTheme()` in `Header` | `html.light` / `html.dark` + `mewtube:theme` |
| Sidebar collapsed | `AppShell` | `mewtube:ui:sidebar-collapsed` |
| Mobile drawer open | `AppShell` | none |
| Autoplay | `WatchPage` | `mewtube:ui:autoplay` (default on) |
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

`AuthContextValue` (`features/auth/auth-context.ts`): `user: AuthUser | null`, `initializing`, `mode`, `isDemo`, `signIn(email, password)`, `signUp(email, password, displayName?)`, `signInDemo()`, `signOut()`.

`AuthUser = { id, email, display_name, avatar_url, isDemo }`.

- **Demo mode:** sessions live in localStorage. `signInDemo()` signs in the bundled `DEMO_USER` (`demo-user-0001`, "Demo Viewer"). `signIn` / `signUp` accept any email (no password check) and create a local user `demo-<email>` with a display name derived from the email. `signOut()` clears the session.
- **Supabase mode:** `getSession()` restores the session on load (`initializing` is true until then). `onAuthStateChange` keeps `user` in sync. `signIn` calls `signInWithPassword`, `signUp` passes `display_name` in user metadata and `emailRedirectTo = window.location.origin`, `signOut` calls `supabase.auth.signOut()`. The `profiles` row is created by the `on_auth_user_created` trigger on `auth.users`.
- `AuthMenu` (header) is the only sign-in UI in piece 1. Piece 2 adds full pages but should keep the same context API.

Signed-in-only behavior on the watch page: reactions, subscriptions, watch later, watch history and adding comments. Signed out, these controls show a toast asking the user to sign in.

## 6. Database schema overview (Supabase)

Full definitions, indexes, triggers and RLS policies are in `supabase/schema.sql`.

| Table | Key columns | Notes |
| --- | --- | --- |
| `profiles` | `id uuid PK` -> `auth.users(id)` | `email`, `display_name`, `handle` (unique), `avatar_url`, `bio`, `created_at`, `updated_at`. Auto-created by trigger `on_auth_user_created`. |
| `categories` | `id text PK` | `name`, `sort_order`. Public read, managed by SQL. |
| `channels` | `id text PK` | `owner_id` -> `profiles(id)` (null for seeded channels), `handle` unique, `name`, `avatar_url`, `banner_url`, `description`, `subscribers_count`, `is_verified`. |
| `videos` | `id text PK` (default `mq` + 9 hex chars) | `channel_id`, `title`, `description`, `thumbnail_url`, `video_url`, `duration_seconds`, `category_id`, `tags text[]`, `views_count`, `likes_count`, `dislikes_count`, `comments_count`, `published_at`. Indexes on channel, category+published, published, views, tags (GIN), full-text title/description (GIN). |
| `comments` | `id text PK` | `video_id`, `author_id` -> `profiles(id)` (null for seeded commenters), `author_name`, `author_avatar_url`, `content` (1-2000 chars), `likes_count`, `parent_id` -> `comments(id)` for future threads. |
| `likes` | PK `(user_id, video_id)` | `value smallint` in (-1, 1). |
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

RLS summary:

- Public read (`select using (true)`): `profiles`, `categories`, `channels`, `videos`, `comments`.
- Owner-only write on those: profiles (own row), channels (owner), videos (owner of the channel), comments (author).
- Private to the owner (`auth.uid() = ...`) for both read and write: `likes`, `subscriptions`, `watch_history`.
- Playlists: readable when `visibility = 'public'` or owned; writable by the owner. `playlist_items` follow the visibility/ownership of their playlist.

Storage buckets (`supabase/storage.sql`): `avatars` (2 MB images), `thumbnails` (5 MB images), `videos` (500 MB MP4/WebM/MOV). Public read; signed-in users can write only inside a folder named with their own user id (`{userId}/...`).

## 7. Demo seed data and `seed.sql`

`src/data/demo.ts` is the source of truth for demo mode: 14 categories, 10 channels, 29 videos, 16 comments, and `DEMO_USER`. `scripts/generate-seed.mjs` bundles that file with esbuild and writes `supabase/seed.sql` (categories, channels, videos, comments) using the same ids. Relative dates are stored as `now() - interval 'N days'`, and seeded videos keep their demo counters.

Run `npm run seed:generate` after changing demo data. Seeded channels and comments have `owner_id` / `author_id` set to `null` because they are not auth users.

## 8. Build and tooling

- Vite config (`vite.config.ts`): React and Tailwind v4 plugins, `@` alias, dev server on `0.0.0.0:3000`, preview on `4173`, and `manualChunks` splitting `react` (react, react-dom, react-router-dom) and `supabase` (@supabase/supabase-js) from the app chunk.
- TypeScript project references: `tsconfig.app.json` (src, DOM libs, strict, `verbatimModuleSyntax`, `erasableSyntaxOnly`) and `tsconfig.node.json` (vite config, eslint config).
- ESLint flat config (`eslint.config.js`): `@eslint/js` recommended, `typescript-eslint` recommended, `react-hooks` recommended, `react-refresh` (warn only for files that export non-components; context files are kept separate from components).
- PWA: `public/manifest.webmanifest` (name/short_name "Mewtube", standalone, `theme_color` `#0f0f0f`, SVG icon) and `public/favicon.svg`. No service worker yet (piece 4).

## 9. Extending the app (piece 2-4 hooks)

- **Auth pages (piece 2):** use `useAuth()`; routes `/signin`, `/signup` can call `signIn`, `signUp`, `signInDemo`. Replace the header `AuthMenu` trigger with links to those pages if wanted.
- **Upload (piece 3):** `UploadPage` uploads to the `videos` and `thumbnails` buckets under `{userId}/...`, gets a public URL, then calls `repository.createVideo({ channelId, title, description, thumbnailUrl, videoUrl, durationSeconds, categoryId, tags })`. Creating a channel row for the user (`owner_id = userId`) is part of that piece.
- **Comment polish (piece 3):** `parent_id` and `comments.updated_at` are already in the schema.
- **Library pages (piece 4):** replace the `ComingSoonPage` routes with real pages using `listWatchHistory`, `listWatchLater`, `listLikedVideos`, and new playlist methods on the repository.
