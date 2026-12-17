# Mewtube

A polished, YouTube-style video app for everyday users. Mewtube matches YouTube's layout, proportions, colors, spacing and behavior closely on desktop and phone, with its own cat-eared play-button logo and branding everywhere.

- **Frontend only:** React 19 + Vite + TypeScript + Tailwind CSS v4 + React Router + lucide-react.
- **No backend server of our own.** Auth and data use the Supabase JS client when configured.
- **Runs fully in demo mode** with no env vars at all, using bundled data and localStorage.

Mewtube now includes the foundation, the channel/upload/library/notifications/Shorts features, full sign-in and sign-up pages, a settings page, and the UI clone pass through piece 2 (header, sidebar, Home, Search, Shorts, watch page and channel pages). See [docs/ROADMAP.md](docs/ROADMAP.md) for what is done and what comes next.

## Routes

| Route | Page |
| --- | --- |
| `/` | Home feed with category chips |
| `/results?search_query=...` | Search results |
| `/watch?v=ID` | Watch page: YouTube-style player, action pills, description, comments, filtered Up next |
| `/shorts`, `/shorts/:id` | Vertical full-screen Shorts player |
| `/@handle`, `/channel/:id` | Channel page (Home, Videos, Shorts, Live, Playlists, Community, About) |
| `/upload` | Upload page: file or URL, title, description, thumbnail, category, visibility |
| `/signin`, `/signup` | Sign in and account creation (YouTube-style cards; demo sign in + Supabase email/password; `?next=` redirect) |
| `/settings` | Settings: account profile, appearance, playback, notifications, Supabase connection, demo data reset |
| `/history`, `/feed/history` | Watch history with remove one / clear all |
| `/library` | Library shortcuts and recent history |
| `/playlists`, `/feed/playlists` | Playlists: Watch later, Liked videos, custom playlists |
| `/playlist?list=ID`, `/playlist/:id` | Playlist detail (`WL`, `LL` or custom id) |
| `/feed/subscriptions` | Subscription feed with channel chips |
| `/you`, `/feed/you` | You page: History, Playlists, Liked, Watch later, Your videos |
| `/notifications`, `/feed/notifications` | Notifications with unread state and mark all as read |
| `/feed/trending`, `/feed/music`, ... | Category feeds |
| `/reports`, `/help` | Sidebar Report history and Help (placeholder pages) |
| `/coming-soon?feature=...` | Placeholder for sidebar footer legal links |

## Features

- **App shell:** sticky 56px header with hamburger + logo, a centered 600px search pill (clear button, attached search button, mic at wide widths), Create pill, notification bell with a red `9+` badge, theme toggle, and avatar or outlined Sign in pill. On phones the search bar opens as a full-width header row. The 240px sidebar stays fixed under the header and collapses to a 72px icon rail; below 1024px it opens as a slide-over drawer with a dim backdrop. It follows YouTube's order: Home, Shorts, Subscriptions (subscribed channel avatars and Show more), You, Explore, Settings, Report history, Help and legal footer links. Mobile bottom navigation stays below 768px.
- **Home feed:** sticky 56px category bar with a bottom border and 32px chips: All, Music, Gaming, Live, News, Sports, Learning, Comedy, Podcasts, Cooking, Travel, Technology, Fashion, Science, plus extra topic chips (Animation, Fitness, Nature, Study, Food, Web development, Film, Indie games). Chips filter the grid by category or tags, edge arrow buttons scroll the row on desktop, and the bar hides while scrolling down on phones. The grid follows the available width: 4 columns at 1440px with the sidebar expanded, 5 with the mini rail, 3 on tablet, 2 around 600px and 1 full-width card on phones. Skeleton loading, empty and error states. Shorts are kept out of the normal grid.
- **Video cards:** 16:9 thumbnail with 12px radius, duration badge, red watched-progress bar when history exists, 36px avatar, 2-line title, channel + verified badge, views and age. Desktop hover darkens the thumbnail, shows Watch later and Add to queue quick buttons and a play overlay, and starts a muted looping preview after a short delay. The three-dot menu has 40px rows: Save to Watch later, Save to playlist, Share, Not interested, Don't recommend channel and Report. "Not interested" and "Don't recommend channel" hide videos (or the whole channel) in this browser.
- **Search:** header search pill filled with the query, mobile full-width search row, and `/results?search_query=...` with filter chips (All, Videos, Shorts, Channels, Playlists) and sort chips (Newest, Popular). Video results are one 1100px column with 360px thumbnails, 20px titles, a channel line, snippet and the same hover preview and menu as home cards. Channels show avatars, handle, subscriber count and Subscribe; Shorts show vertical cards; Playlists show stacked thumbnails, title and count. Uploaded videos are searchable; empty searches get a clear empty state with the query.
- **Watch page:** 16:9 player on the left (up to 1100px, rounded 12px) and a ~390px Up next column 24px away. The custom HTML5 player has a large center play button, play/pause, next, volume icon with a hover slider, `0:12 / 3:45` time, captions, settings popup (Autoplay, 0.25x-2x speed, quality list, subtitles), miniplayer, theater at xl and fullscreen; controls auto-hide after 2.8s while playing and return on mouse move, touch or keyboard focus. Red progress bar with buffered line and hover scrubber dot; phones get tap controls with no hover-only controls and a bottom-sheet settings menu. Under the player: 20px title, 40px avatar, name, `@handle • subscribers`, solid Subscribe, and 36px #272727 action pills — Like|Dislike with count, Share, Save (save to playlist dialog), Download and more. The description box is a rounded #272727 block with views/date, blue hashtags, `...more`, and a related strip. Comments show `N Comments`, sort menu, @handle + time, like/dislike, reply, three-dot menu, expandable replies and a working reply composer. Up next has filter chips (All, From the channel, Related, current topic), horizontal cards (168px thumbnails, 2-line title, channel, views + time, menu), autoplay toggle and queue panel; when a video ends with autoplay on, the next queued video plays, otherwise the next recommendation.
- **Dialogs:** YouTube-style rounded dark dialogs for Save to playlist (checkbox list), Share (link + copy) and Download (clear "not available yet" message). Cancel is neutral, primary actions are blue text buttons; Escape and backdrop click close them. The save dialog shows a sign-in prompt when signed out.
- **Comments:** sort by Top or Newest, add comments, like/unlike comments, three-dot menu, and one level of replies with expand/collapse.
- **Channel pages:** 16:9-ish rounded banner on phones and full-width 6.2:1 banner on desktop with a dark gradient when an image exists, neutral grey fallback; 80px/160px avatar overlapping the header; 36px name, verified badge, handle, subscribers and video count; description snippet and Links; solid Subscribe, joined grey state, optional Join for verified channels and a Bell; tabs Home (featured video + latest uploads), Videos, Shorts, Live, Playlists, Community and About with underline active tab. Works with `/@handle` and `/channel/:id`.
- **Upload:** file picker or pasted URL, title, description, thumbnail (file or URL), category, visibility (Public/Unlisted/Private), tags. New videos appear on Home, in search and on your channel page. In Supabase mode files go to the `videos` and `thumbnails` buckets; in demo mode a chosen file plays from a temporary blob URL while the tab stays open, and the watch page explains clearly when the file is gone after a reload. Thumbnails are saved as compressed data URLs in localStorage.
- **History, Library and Playlists:** `/history` lists watched videos with remove-one and clear-all. `/library` links to history and playlists. `/playlists` lists Watch later, Liked videos and custom playlists (create, rename, delete). `/playlist?list=...` shows the items and removes them. Save on the watch page opens a picker that toggles Watch later and custom playlists and can create a new playlist.
- **Subscriptions feed:** `/feed/subscriptions` shows latest videos from subscribed channels with channel chips and an empty state.
- **You page:** `/feed/you` shows the avatar, handle and tabs for History, Playlists, Liked videos, Watch later and Your videos.
- **Notifications:** `/notifications` lists new uploads from subscribed channels plus likes on comments and videos (demo data), an unread badge in the header that updates, and Mark all as read.
- **Shorts:** `/shorts` and `/shorts/:id` play five demo Shorts with instant scroll-snap swiping, all slides mounted and preloaded with no poster/spinner flash, URL updates without remounting the player, keyboard Up/Down, on-screen desktop arrows, touch swipe, progress line, title, channel, like/dislike, comments, mute and share.
- **Accounts:** `/signin` and `/signup` pages with a **Demo sign in** button, email/password sign in, account creation (display name, email, password + confirm) and an email-confirmation screen with resend in Supabase mode. The header shows a "Sign in" link when signed out and an avatar menu when signed in (Your page, Settings, Sign out).
- **Settings:** `/settings` (also in the sidebar, avatar menu and You page) covers account profile edit (display name, avatar URL), appearance (dark/light), playback defaults (autoplay, default speed used by the player), notification preferences, Supabase connection state, and a reset button for demo data.
- **Themes:** dark (default) and light, toggled in the header or Settings, stored in localStorage.
- **Data layer:** one `AppRepository` interface with a demo implementation and a Supabase implementation. Likes, subscriptions, playlists, notifications, comments, history and uploads work in both.
- **Supabase SQL:** schema, RLS, triggers, storage buckets and seed data in `supabase/`.
- **PWA basics:** `public/manifest.webmanifest` and `public/favicon.svg` with the name and theme color "Mewtube".

## Demo limits

- Uploaded video files use a temporary blob URL in demo mode. They play in the current tab only. After a page reload the watch page shows a clear message that the local file is gone and asks you to upload again or use a pasted URL. Pasted URLs are stored as text and keep working.
- Email updates are saved as a preference only; Mewtube does not send email itself (use your Supabase project's email settings).
- Thumbnails chosen in demo mode are resized and saved as JPEG data URLs in localStorage.
- Download shows a message because Mewtube does not offer file downloads.
- Captions and video quality are placeholders. Comment replies are one level deep only.
- Shorts use the existing public sample clips. There is no separate Shorts creation flow.

## Screenshots

Screenshots are added in a later pass. Placeholders for the README:

| View | File |
| --- | --- |
| Home (dark, desktop) | `docs/screenshots/home-desktop-dark.png` |
| Watch page (desktop) | `docs/screenshots/watch-desktop.png` |
| Home (mobile, 360px) | `docs/screenshots/home-mobile-dark.png` |
| Home (light) | `docs/screenshots/home-light.png` |

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000. No env vars are needed: Mewtube starts in demo mode.

```bash
npm run typecheck   # TypeScript, no emit
npm run lint        # ESLint (flat config)
npm run build       # tsc -b && vite build  -> dist/
npm run preview     # serve the production build on http://localhost:4173
npm run seed:generate  # rebuild supabase/seed.sql from src/data/demo.ts
```

Requirements: Node 20.19+ or 22.12+ (Vite 7). Tested with Node 24.

## Demo mode

Demo mode is automatic when `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is missing or invalid. A small "demo" superscript appears next to the logo, and the sign-in popover says "Demo mode".

- The catalog (29 videos + 5 Shorts, 10 channels, 14 categories, 18 comments) comes from `src/data/demo.ts`.
- On `/signin`, click **Demo sign in** to sign in as **Demo Viewer**. Any email and password also work in demo mode, and `/signup` creates a local account in this browser.
- User-created state is stored in `localStorage` under the `mewtube:` prefix:

| Key | Contents |
| --- | --- |
| `mewtube:demo:session` | Signed-in demo user |
| `mewtube:demo:reactions:<userId>` | Video likes and dislikes |
| `mewtube:demo:videoDeltas` | Like/dislike counter adjustments |
| `mewtube:demo:comments:<videoId>` | Comments added by the user |
| `mewtube:demo:subscriptions:<userId>` | Subscribed channel ids |
| `mewtube:demo:watchLater:<userId>` | Watch later video ids |
| `mewtube:demo:history:<userId>` | Watch history entries |
| `mewtube:demo:videos` | Videos created through `createVideo` |
| `mewtube:demo:userChannels` | Channel rows created for uploaders |
| `mewtube:demo:playlists`, `mewtube:demo:playlistItems:<id>` | Custom playlists and their items |
| `mewtube:demo:commentLikes:<userId>`, `mewtube:demo:commentDeltas` | Comment likes and count changes |
| `mewtube:demo:notifications:<userId>` | Notifications and read state |
| `mewtube:theme` | `dark` or `light` |
| `mewtube:ui:sidebar-collapsed`, `mewtube:ui:autoplay`, `mewtube:ui:playbackRate`, `mewtube:ui:notifications` | UI preferences (sidebar, autoplay, default playback speed, notification toggles) |
| `mewtube:ui:queue` | Player queue (video ids) |
| `mewtube:ui:hidden` | Videos marked "Not interested" or "Don't recommend channel" |
| `mewtube:ui:hidden-channels` | Channels marked "Don't recommend channel"; all their videos are hidden from Home and search |

To reset demo state, open **Settings → Demo data → Reset demo data**, run `clearDemoState()` from `@/lib/data` in the browser console, or clear site data.

### Demo data sources

- **Videos:** public sample MP4 files that were checked to return HTTP 200/206 and play in the browser: archive.org (Big Buck Bunny, Sintel, Elephants Dream, Tears of Steel), media.w3.org trailers, MDN (`flower.mp4`), Video.js (`oceans.mp4`), samplelib.com and test-videos.co.uk clips. Durations in `src/data/demo.ts` match the real files.
- **Why not Google's `gtv-videos-bucket`?** The sample URLs (`BigBuckBunny.mp4`, `ForBiggerBlazes.mp4`, ...) that are often used in tutorials now return **403 AccessDenied**, so they are not used.
- **Thumbnails and avatars:** `picsum.photos` seeded images (`https://picsum.photos/seed/mewtube-<id>/640/360`). They always resolve to the same image for the same seed. Channel banners are `null` in demo data so channel pages use the neutral grey token fallback.
- **Fonts:** Roboto via Google Fonts, with an Arial / system font fallback stack.

## Connecting your own Supabase project

1. Create a project at supabase.com.
2. Run `supabase/schema.sql`, then `supabase/seed.sql`, then `supabase/storage.sql` in the SQL Editor.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Restart `npm run dev`. The app switches to Supabase mode automatically.

Full step-by-step instructions, including email auth settings and redirect URLs, are in [docs/SUPABASE.md](docs/SUPABASE.md).

## Project structure

```
mewtube/
├─ public/                    favicon.svg, manifest.webmanifest
├─ scripts/                   generate-seed.mjs (demo data -> supabase/seed.sql)
├─ supabase/                  schema.sql, storage.sql, seed.sql
├─ docs/                      DESIGN.md, ARCHITECTURE.md, ROADMAP.md, SUPABASE.md
├─ src/
│  ├─ components/
│  │  ├─ layout/              AppShell, Header, Sidebar, MobileNav, MobileDrawer, navItems
│  │  ├─ ui/                  Avatar, EmptyState, IconButton, Logo, VerifiedBadge
│  │  └─ video/               VideoCard, VideoThumbnail, VideoRow, ChannelResultRow, PlaylistResultRow,
│  │                          VideoMenu, VideoGrid, VideoCardSkeleton, CategoryChips,
│  │                          VideoPlayer, UpNextList, DescriptionBox
│  ├─ features/
│  │  ├─ auth/                AuthProvider, auth-context, AuthMenu, AuthCard, auth-form
│  │  ├─ comments/            CommentsSection (sort, likes, replies)
│  │  ├─ videos/              useVideos, useVideoActions, useWatchProgress, prefs (queue, hidden videos/channels)
│  │  ├─ search/              buildResultsPath, useVideoSearch
│  │  ├─ playlists/           PlaylistPicker dialog
│  │  ├─ queue/               QueuePanel
│  │  ├─ notifications/       events (header badge refresh)
│  │  ├─ subscriptions/       README
│  │  ├─ history/             README
│  │  ├─ upload/              README
│  │  ├─ settings/            prefs (playback speed default, notification preferences)
│  │  └─ toast/               ToastProvider, toast-context
│  ├─ pages/                  HomePage, ResultsPage, WatchPage, FeedPage, ChannelPage,
│  │                          UploadPage, HistoryPage, LibraryPage, PlaylistsPage,
│  │                          PlaylistDetailPage, SubscriptionsPage, YouPage,
│  │                          NotificationsPage, ShortsPage, SignInPage, SignUpPage,
│  │                          SettingsPage, ComingSoonPage, NotFoundPage
│  ├─ hooks/                  useTheme, useMediaQuery, useClickOutside
│  ├─ lib/
│  │  ├─ config.ts            app config + demo/supabase detection
│  │  ├─ format.ts            duration, views, dates
│  │  ├─ supabase/client.ts   shared Supabase client (null in demo mode)
│  │  └─ data/                repository.ts (interface), demoRepository.ts,
│  │                          supabaseRepository.ts, localStore.ts, index.ts
│  ├─ data/demo.ts            demo seed data
│  ├─ types/index.ts          domain models
│  ├─ styles/index.css        Tailwind v4 entry + design tokens
│  ├─ App.tsx                 providers + routes
│  └─ main.tsx                entry
├─ AGENTS.md                  rules and conventions for future agents
├─ .env.example
└─ package.json
```

## Roadmap

| Piece | Scope |
| --- | --- |
| 1 (done) | Foundation: scaffold, design system, app shell, home feed, search results, watch page + player, demo data, data layer, Supabase SQL, docs |
| 2 (done) | Full auth screens: `/signin`, `/signup`, email confirmation + resend, header account menu, profile edit in Settings |
| 3 (done) | Upload flow, comments polish (threads, likes, sort), queue, playlist picker, card overflow menu, Shorts, channel pages, history, library, playlists, subscriptions feed, You page, notifications |
| 4 (partial) | Settings page done. Remaining: PWA service worker/offline caching, accessibility and performance pass |
| UI clone 1 (done) | Global chrome, sidebar, category bar, home grid/cards and search results matched to YouTube at 1440px and 360px in dark and light |
| UI clone 2 (done) | Shorts swipe fix, chips/buttons audit, watch page, player controls, dialogs and channel pages matched to YouTube at 1440px and 360px in dark and light |
| UI clone 3 (next) | Upload and remaining pages, final QA, optional Supabase setup |

See [docs/ROADMAP.md](docs/ROADMAP.md) for details.

## License

Private project. Demo videos are public sample files by their respective owners (Blender Foundation open movies, W3C, MDN, Video.js, samplelib, test-videos.co.uk).
