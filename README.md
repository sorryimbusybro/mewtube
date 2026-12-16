# Mewtube

A polished, YouTube-style video app for everyday users. Mewtube matches YouTube's layout, proportions, colors, spacing and behavior closely on desktop and phone, with its own cat-eared play-button logo and branding everywhere.

- **Frontend only:** React 19 + Vite + TypeScript + Tailwind CSS v4 + React Router + lucide-react.
- **No backend server of our own.** Auth and data use the Supabase JS client when configured.
- **Runs fully in demo mode** with no env vars at all, using bundled data and localStorage.

> This is piece 1 of a multi-step build. See [docs/ROADMAP.md](docs/ROADMAP.md) for what is done and what comes next.

## Features (piece 1)

- **App shell:** sticky 56px header, 240px sidebar that collapses to a 72px icon rail, mobile bottom navigation, slide-over drawer, horizontally scrolling category chips.
- **Home feed:** 14 category chips, responsive 1/2/3/4-column video grid, skeleton loading, empty and error states.
- **Video cards:** 16:9 thumbnail with duration badge, 36px avatar, 2-line title, channel + verified badge, views and age, hover overflow menu, and desktop hover quick actions ("Add to queue", "Save to Watch later").
- **Search:** header search pill with clear button and mic, `Enter` goes to `/results?search_query=...`; results page with a mobile search bar, result count and empty state.
- **Watch page:** custom HTML5 player (play/pause, seek with hover time and buffering bar, volume/mute, playback speed, captions placeholder, theater mode, fullscreen, keyboard shortcuts), title, like/dislike, share, save, download, channel row with subscribe, expandable description, comments (read + add), "Up next" with autoplay toggle and compact items.
- **Accounts:** "Sign in" popover with one-click **Demo sign in** and an email form. In Supabase mode it performs real email/password sign in and sign up.
- **Themes:** dark (default) and light, toggled in the header, stored in localStorage.
- **Data layer:** one `AppRepository` interface with a demo implementation and a Supabase implementation. Likes, subscriptions, watch later, comments and watch history already work in both.
- **Supabase SQL:** schema, RLS, triggers, storage buckets and seed data in `supabase/`.
- **PWA basics:** `public/manifest.webmanifest` and `public/favicon.svg` with the name and theme color "Mewtube".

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

- The catalog (29 videos, 10 channels, 14 categories, 16 comments) comes from `src/data/demo.ts`.
- Click **Sign in → Demo sign in** to sign in as **Demo Viewer**. Any email and password also work in demo mode.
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
| `mewtube:demo:videos` | Videos created through `createVideo` (piece 3) |
| `mewtube:theme` | `dark` or `light` |
| `mewtube:ui:sidebar-collapsed`, `mewtube:ui:autoplay` | UI preferences |

To reset demo state, run `clearDemoState()` from `@/lib/data` in the browser console, or clear site data.

### Demo data sources

- **Videos:** public sample MP4 files that were checked to return HTTP 200/206 and play in the browser: archive.org (Big Buck Bunny, Sintel, Elephants Dream, Tears of Steel), media.w3.org trailers, MDN (`flower.mp4`), Video.js (`oceans.mp4`), samplelib.com and test-videos.co.uk clips. Durations in `src/data/demo.ts` match the real files.
- **Why not Google's `gtv-videos-bucket`?** The sample URLs (`BigBuckBunny.mp4`, `ForBiggerBlazes.mp4`, ...) that are often used in tutorials now return **403 AccessDenied**, so they are not used.
- **Thumbnails and avatars:** `picsum.photos` seeded images (`https://picsum.photos/seed/mewtube-<id>/640/360`). They always resolve to the same image for the same seed.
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
│  │  └─ video/               VideoCard, VideoGrid, VideoCardSkeleton, CategoryChips,
│  │                          VideoPlayer, UpNextList, DescriptionBox
│  ├─ features/
│  │  ├─ auth/                AuthProvider, auth-context, AuthMenu
│  │  ├─ comments/            CommentsSection
│  │  ├─ videos/              useVideos data hook
│  │  ├─ search/              buildResultsPath, useVideoSearch
│  │  ├─ playlists/           README (piece 4 plan)
│  │  ├─ subscriptions/       README (piece 4 plan)
│  │  ├─ history/             README (piece 4 plan)
│  │  ├─ upload/              README (piece 3 plan)
│  │  └─ toast/               ToastProvider, toast-context
│  ├─ pages/                  HomePage, ResultsPage, WatchPage, FeedPage,
│  │                          ComingSoonPage, NotFoundPage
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
| 2 | Auth screens (sign in, sign up, email confirmation, profile menu page) on top of the existing auth context |
| 3 | Upload flow (storage upload + `createVideo`), comments polish (threads, edit, delete, likes), real like/dislike UI states |
| 4 | Channel pages, subscriptions feed, library pages (History, Playlists, Watch later, Liked), settings, notifications, PWA offline caching, GitHub push |

See [docs/ROADMAP.md](docs/ROADMAP.md) for details.

## License

Private project. Demo videos are public sample files by their respective owners (Blender Foundation open movies, W3C, MDN, Video.js, samplelib, test-videos.co.uk).
