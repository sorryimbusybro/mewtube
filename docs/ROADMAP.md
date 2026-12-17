# Mewtube roadmap

Mewtube is built in four pieces. Each piece must leave the app working in demo mode and with Supabase, with `npm run build`, `npm run typecheck` and `npm run lint` passing.

## Piece 1 — Foundation (done)

- Project scaffold: React 19 + Vite + TypeScript + Tailwind CSS v4 + React Router + lucide-react + Supabase JS, with the folder structure described in `AGENTS.md`.
- Design system: dark theme by default and a light theme, CSS variables and Tailwind tokens, Roboto-like font stack, custom Mewtube logo (cat-eared play badge + wordmark), favicon and PWA manifest.
- App shell: sticky 56px header, 240px sidebar with a 72px icon rail, mobile bottom navigation, slide-over drawer, category chips, scrollbar, focus and hover states.
- Home feed: 14 category chips, 1/2/3/4-column responsive video grid, skeletons, empty and error states, card hover quick actions.
- Search: header search pill (clear button, search button, mic), `/results?search_query=...` results page with a mobile search bar, result count and empty state.
- Watch page: `/watch?v=ID` with the custom HTML5 player (play/pause, progress with buffering and hover time, volume/mute, playback speed, captions placeholder, theater, fullscreen, keyboard shortcuts), title, like/dislike, share/save/download, channel row with subscribe, expandable description, comments (read + add), Up next with autoplay toggle.
- Demo data: 29 videos across 14 categories, 10 channels, 18 comments (two replies added in UI clone piece 2), a demo user, working public sample MP4s, picsum thumbnails.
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

## UI clone pass — Piece 1 (done — current build)

The owner asked for the interface to match youtube.com as closely as possible, with Supabase setup left optional for the end. This piece covers the global chrome, Home and Search:

- **Top bar (all pages):** 56px, `bg-bg`, hamburger + compact/full logo lockup, centered 600px search pill with clear + attached submit button at `xl`, distinct submit background, mic at wide widths, Create pill (icon-only at `sm`), bell with red unread badge, theme toggle, and avatar or outlined Sign in pill. Phones get a full-width search row opened from the search icon.
- **Sidebar:** 240px sticky / 72px rail, plus mobile drawer with dim backdrop. YouTube order: Home, Shorts, Subscriptions (subscribed channels with avatars and Show more), You (Your channel, History, Playlists, Watch later, Liked videos; signed-out sign-in block), Explore (adds Live, Fashion, Podcasts), Settings, Report history, Help, footer legal links. Active rows use a filled background and filled icon.
- **Home:** 56px sticky category bar with bottom border, 22 chips (categories + topic chips), active chip tokens, desktop edge-fade arrow buttons, phone scroll-hide, skeleton chips. Grid is width-driven: 4 columns at 1440px with the 240px sidebar, 5 with the 72px rail or from 1536px expanded, 3 on tablet (including 1024px beside the expanded sidebar), 2 around 600-783px, 1 on phones.
- **Cards:** shared `VideoThumbnail` with duration badge, watched red bar from history, desktop hover darken, play overlay, Watch later / Add to queue buttons, muted looping preview after 550ms, 36px avatar, 2-line title, channel + verified, views • age, and the new 6-row 40px overflow menu (Save to Watch later, Save to playlist, Share, Not interested, Don't recommend channel, Report).
- **Search results:** query filled in the header, filter chips All / Videos / Shorts / Channels / Playlists, sort chips Newest / Popular, 1100px one-column video rows with 360px thumbnails and the same hover preview/menu, channel rows with Subscribe, vertical Shorts cards, stacked-thumbnail playlist rows, counting summaries and query-specific empty states.
- **Data/seed:** `listChannels` added to both repositories; demo categories reordered to match the chips and `tech` is displayed as "Technology"; `supabase/seed.sql` regenerated. `mewtube:ui:hidden-channels` stores "Don't recommend channel".
- **QA:** typecheck, lint and build pass; browser QA at 1440px and 360px in dark and light, sidebar expanded/mini, phone drawer, search overlay, menus, playlist save, watched bar, subscriptions and GitHub Pages base path.

Still for the next UI clone pieces:

- Piece 2: done — see below.
- Piece 3: upload and the remaining pages, final cross-page QA, then optional Supabase setup instructions.

## UI clone pass — Piece 2 (done — current build)

This piece covers Shorts, chips/buttons/save-style controls, the watch page and channel pages:

- **Shorts swipe fix:** `/shorts` loads the list once and keeps every slide mounted with its `<video preload="auto">`; scrolling only changes the active index and URL (`replace`), never refetches or remounts the player. The next/previous Short is already buffered, so swiping is instant with no poster, skeleton, spinner or play-overlay flash. Keyboard Up/Down, desktop arrows, touch swipe, scroll-snap, progress line, reactions and share all work; the player does not remount when the URL updates.
- **Chips/buttons/controls audit:** one token system everywhere. Chips and action pills use `bg-chip` (#272727 dark / #f2f2f2 light) with `bg-chip-hover`; active chips are white in dark and black in light; links, signed-in accents and the outlined Sign in button use `--link` (#3ea6ff dark / #065fd4 light); Subscribe is solid white/black, Subscribed is grey `bg-chip`; Liked uses a filled thumb; dialog primary buttons are blue text. Removed blue tint cards, red-tinted error boxes, red destructive buttons, low-contrast white-on-light-blue primary buttons and other off-brand colors from Settings, Playlists, auth pages, Upload, You and queue/save controls.
- **Watch page:** two-column layout at xl (main player up to 1100px, 24px gap, 390px Up next); 16:9 black player rounded 12px; title 20px bold; one channel/actions row at 1440px with 40px avatar, `@handle • subscribers`, Subscribe, joined Like|Dislike pill, Share, Save, Download and more menu; phone action row scrolls sideways. Description box is rounded `bg-chip` with views/date, blue hashtags, `...more`, publish/category details and a related strip. Comments show @handle, time, Like/Dislike, Reply, three-dot menu, expandable replies and a reply composer. Up next has filter chips (All, From the channel, Related, current topic), horizontal cards (168px thumbnails, 8px gap, 2-line title, channel, views + time, menu), autoplay toggle and queue panel. Recommendations exclude Shorts in both repositories.
- **Player:** native-looking controls — large center play, play/pause, next, mute + desktop hover volume slider with round thumb, time, CC, settings popup (Autoplay, 0.25x-2x speed, quality list, subtitles), miniplayer, theater at xl+, fullscreen; controls auto-hide after 2.8s while playing and show on mouse move/tap/keyboard focus; red progress bar with buffered line and hover scrubber dot; phones hide miniplayer/theater and the hover slider, and settings opens as a bottom sheet above the bottom nav. Settings popup is height-clamped so it never clips above the player.
- **Dialogs:** shared `Dialog` component (rounded, dim backdrop, Escape/backdrop/close button). Save to playlist is a checkbox list with a create-new row and a sign-in prompt for guests; Share has a link input, copy button and share targets; Download explains availability with quality rows. Cancel is neutral, primary actions are blue text buttons.
- **Channel page:** full visual clone for `/@handle` and `/channel/:id`: banner (rounded 16:9 on phone, 6.2:1 desktop, dark gradient over images, neutral grey token fallback), 80px/160px avatar overlapping the header, 36px name, verified badge, handle, subscribers and video count, description snippet and Links, Subscribe (solid / grey joined), Join for verified channels, Bell, and all seven tabs (Home, Videos, Shorts, Live, Playlists, Community, About) with underline active state and clean empty states. Home uses the home card grid widths.
- **Data/seed:** demo channel banners set to `null` (neutral fallback), two seeded replies added to the first video, `getRecommendedVideos` excludes Shorts in demo mode, and `supabase/seed.sql` regenerated (34 videos, 18 comments).
- **QA:** typecheck, lint, build and `/mewtube/` base build pass; browser QA at 1440px and 360px in dark and light for watch, Shorts (four real touch swipes at 360px, same DOM nodes, no loading overlay, active video readyState 4 and playing after each), channel (`/@` and `/channel/:id`), Home and Search chips; no horizontal overflow; signed-in Save checkbox list, likes, subscribe, comment and reply composer tested in demo mode.

Still for piece 3:

- Upload and the remaining pages polish, final cross-page QA, then optional Supabase setup instructions.

## Piece 3/4 library update (done before UI clone piece 2)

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
