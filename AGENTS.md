# AGENTS.md — rules for working on Mewtube

Read this file before you change code. It describes the project rules, the folder map and where new things go.

## Product rules

1. **Product name is Mewtube everywhere** (logo, title, PWA manifest, UI copy). Never use "YouTube" in the UI. It is fine in docs and code comments when describing the visual reference.
2. **Match YouTube's layout and density closely.** Use the measurements and tokens in [docs/DESIGN.md](docs/DESIGN.md). Do not invent new spacing or colors when a token exists.
3. **The app must always run in demo mode** with no env vars. Any feature you add must work without Supabase, using bundled data or localStorage.
4. **No backend of our own, no paid services, no hardcoded secrets.** Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (anon key only).
5. **Do the piece you were asked to do.** Pieces are listed in [docs/ROADMAP.md](docs/ROADMAP.md). Do not start the next piece early.

## Do-not-break rules

- `npm run build`, `npm run typecheck` and `npm run lint` must pass.
- No horizontal scrolling at 360px width on any page. Test with `document.documentElement.scrollWidth <= document.documentElement.clientWidth`.
- Every page must render in **both** dark and light themes. Use tokens (`bg-bg`, `text-text`, `text-text-secondary`, `bg-chip`, `border-border`, ...), never raw hex values, except inside the player (always dark chrome) and the logo.
- Do not rename the localStorage keys listed in README.md or the demo ids in `src/data/demo.ts`. `supabase/seed.sql` uses the same ids.
- Do not swap the demo video URLs for Google's `gtv-videos-bucket` files. They return 403. See README.md "Demo data sources".
- Every page must be usable when signed out. Signed-in-only actions show a friendly toast instead of failing.
- Do not call `createClient` in components. Use `repository` from `@/lib/data` and the auth hooks.
- Keep key controls marked with `data-testid` (and `aria-label` where there is no text). See the table in docs/DESIGN.md.

## Stack and scripts

- React 19, Vite 7, TypeScript 5.9 (strict, `noUnusedLocals`, `verbatimModuleSyntax`, `erasableSyntaxOnly`), Tailwind CSS v4 through `@tailwindcss/vite`, React Router 7 (`react-router-dom`), lucide-react icons, `@supabase/supabase-js` v2.
- Path alias: `@/` -> `src/`.
- Scripts: `dev` (port 3000), `build`, `typecheck`, `lint`, `preview` (port 4173), `seed:generate`.

## Folder map

| Folder | What goes there |
| --- | --- |
| `src/components/ui/` | Small reusable UI pieces with no data fetching: Avatar, Dialog, EmptyState, IconButton, Logo, VerifiedBadge |
| `src/components/layout/` | App frame: AppShell, Header, Sidebar, MobileNav, MobileDrawer, navItems |
| `src/components/video/` | Video-specific presentational components: VideoCard, VideoMenu, VideoGrid, VideoCardSkeleton, CategoryChips, VideoPlayer, UpNextList, DescriptionBox |
| `src/pages/` | One component per route. Pages compose features and components and own route-level state |
| `src/features/<name>/` | Feature logic: hooks, provider/context files and feature-only components. Existing: auth, comments, videos (hook + `prefs.ts` for queue/hidden + DownloadDialog), share (ShareDialog), search, playlists (PlaylistPicker), queue (QueuePanel), notifications (events), subscriptions, history, upload, toast |
| `src/hooks/` | Generic reusable hooks: useTheme, useMediaQuery, useClickOutside |
| `src/lib/` | Framework-free helpers: config.ts, format.ts, validation |
| `src/lib/supabase/` | Supabase client only (`client.ts`) |
| `src/lib/data/` | Data layer: `repository.ts` (interface), `demoRepository.ts`, `supabaseRepository.ts`, `localStore.ts`, `index.ts` (exports `repository`) |
| `src/data/` | Bundled demo seed data (`demo.ts`) |
| `src/types/` | Domain models (`index.ts`), snake_case to match the database |
| `src/styles/` | `index.css`: Tailwind import, design tokens, base styles, utilities |
| `supabase/` | `schema.sql`, `storage.sql`, `seed.sql` |
| `scripts/` | Maintenance scripts (`generate-seed.mjs`) |
| `docs/` | DESIGN.md, ARCHITECTURE.md, ROADMAP.md, SUPABASE.md |
| `public/` | Static files: favicon.svg, manifest.webmanifest |

## How to add a page

1. Create `src/pages/MyPage.tsx` with a named export (`export function MyPage()`).
2. Add a `<Route path="my-path" element={<MyPage />} />` inside the `<Route element={<AppShell />}>` group in `src/App.tsx`.
3. Add a nav entry in `src/components/layout/navItems.ts` if the page belongs in the sidebar or explore list.
4. Use `useVideos({...})` for simple lists, or a feature hook for anything with mutations.
5. Show a skeleton while loading, an `EmptyState` for no data and an error state with a "Try again" button.
6. Check both themes, mobile 360px and desktop 1440px.

If a page is not built yet, route it to `ComingSoonPage` with a `preset` instead of leaving a dead link.

## How to add a component

- Reusable across features -> `src/components/ui/`. Layout-level -> `src/components/layout/`. Video-specific -> `src/components/video/`. Used by one feature only -> `src/features/<name>/`.
- Use a named export, a typed props interface, and Tailwind classes that use design tokens.
- Use `React.ComponentProps<'button'>`-style typing if you wrap a native element. `IconButton` already wraps a 40px round icon button with a required `label`.
- Icons come from `lucide-react` only. Default size 24 in the header and sidebar, 20 in compact buttons, 16-18 inside text.

## How to add a data call

1. Add the method to the `AppRepository` interface in `src/lib/data/repository.ts` with typed input and output.
2. Implement it in `src/lib/data/demoRepository.ts` (bundled data + localStorage via `readStore`/`writeStore`).
3. Implement it in `src/lib/data/supabaseRepository.ts` (PostgREST query, map rows to camel/snake types in `src/types`).
4. If Supabase needs schema changes, update `supabase/schema.sql` (tables, indexes, RLS policies, triggers) and `docs/ARCHITECTURE.md`.
5. If demo data changes, update `src/data/demo.ts` and run `npm run seed:generate`.
6. Consume it through a hook in `src/features/<name>/`; never call `DemoRepository` or `SupabaseRepository` directly from a component.

Viewing a video or loading recommendations uses `repository.getVideo` / `getRecommendedVideos` directly in `WatchPage`; new read hooks are welcome.

## Responsive rules

Breakpoints are Tailwind defaults: `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px, `2xl` 1536px.

| Range | Sidebar | Header | Bottom nav | Grid columns |
| --- | --- | --- | --- | --- |
| < 640px | Hidden, opens in drawer | Hamburger + compact logo + search icon + theme + full Sign in pill / avatar; search opens a full-width header row | Visible (Home, Shorts, Create, Subscriptions, You) | 1 |
| 640 - 767px | Hidden, drawer | Adds full search pill, icon-only Create, notifications | Visible | 2 |
| 768 - 1023px | Hidden, drawer | Same desktop header | Hidden | 2 |
| 1024 - 1279px | Persistent, 240px or 72px rail | Full desktop header, "Create" label, search centered between controls | Hidden | 3 with expanded sidebar (from 232px auto-fill minimum), more with 72px rail; 4 at 1280px expanded |
| 1280px+ | Persistent | Search row absolutely centered (600px); mic when signed in, and for signed-out users from 1360px | Hidden | 4 at 1440px with the 240px sidebar, 5 with the 72px rail (Watch page becomes two columns, Up next is 402px) |
| 1536px+ | Persistent | Same desktop header | Hidden | Width-driven auto-fill with 232px minimum: 4 at 1440px expanded, 5 from 1536px expanded, 6 at 1920px |

- The drawer opens from the hamburger below 1024px. It closes on backdrop click, Escape, and navigation.
- Below `md`, add bottom padding (`pb-16`) so content is not hidden behind the bottom navigation.
- Wide rows (watch page actions, chips, search filter chips) scroll horizontally with `no-scrollbar` instead of wrapping or pushing the page wider.
- Home grid columns are not fixed breakpoints: use the `VIDEO_GRID_CLASS` / `repeat(auto-fill, minmax(min(100%, 232px), 1fr))` pattern (1 column below 600px) so the grid follows sidebar width changes. The 232px minimum keeps 3 columns beside the 240px sidebar at 1024px with a scrollbar; 240px would drop to 2 there.
- Never use a fixed pixel width without `max-w-full` or `min-w-0` on the flex parent.

## Design rules (short version)

- Tokens: `bg-bg` #0f0f0f, `bg-elevated` #212121, `bg-chip` #272727, `text-text` #f1f1f1, `text-text-secondary` #aaaaaa, `border-border` #3f3f3f, `bg-accent` #ff0033, `text-link` #3ea6ff (dark). Light theme values live in `.light` in `src/styles/index.css`.
- Header 56px with `bg-bg`, sidebar 240px, rail 72px, thumbnails 16:9 with `rounded-xl` (12px), card avatars 36px, chips 32px high with `rounded-lg` inside a 56px Home bar, card titles 15-16px, search result titles 20px desktop / 16px phone, metadata 12-14px. Search tokens: `border-search-border`, `bg-search`, `bg-search-button`, `bg-search-button-hover`.
- Hover reveals controls (card overflow menu, quick actions, Up next menu). Do not hide essential controls behind hover only.
- Use `bg-hover` / `bg-active` / `bg-chip-hover` for hover and press states. Focus styles come from the global `:focus-visible` outline.
- Full details and measurements: [docs/DESIGN.md](docs/DESIGN.md).

## Docs to update when you change things

| Change | Update |
| --- | --- |
| Routes, data flow, storage keys | `docs/ARCHITECTURE.md` |
| Tokens, sizes, new shared components | `docs/DESIGN.md` |
| What is done / planned | `docs/ROADMAP.md` (and README roadmap table) |
| SQL, env vars, Supabase setup | `docs/SUPABASE.md`, `README.md` |
