# Mewtube design system

Mewtube follows YouTube's visual language closely: dark UI by default, dense information, 12px rounded 16:9 thumbnails, 32px category chips and a 56px header. All tokens live in `src/styles/index.css` and are mapped to Tailwind utilities with `@theme inline`. Use the utilities, not raw hex values.

## 1. Color tokens

### Dark theme (default, `html.dark`)

| Token | Value | Tailwind utility examples | Use |
| --- | --- | --- | --- |
| `--bg` | `#0f0f0f` | `bg-bg` | Page and sidebar background |
| `--header-bg` | `rgba(15,15,15,0.96)` | `bg-header` | Sticky header |
| `--elevated` | `#212121` | `bg-elevated` | Elevated surfaces |
| `--elevated-hover` | `#383838` | `bg-elevated-hover` | Hover on elevated surfaces |
| `--menu-bg` | `#282828` | `bg-menu` | Popover menus (account, auth) |
| `--menu-hover` | `rgba(255,255,255,0.10)` | `bg-menu-hover` | Menu row hover |
| `--chip` | `#272727` | `bg-chip` | Chips, pills, description box, icon buttons |
| `--chip-hover` | `#3f3f3f` | `bg-chip-hover` | Chip and pill hover |
| `--chip-active-bg` | `#f1f1f1` | `bg-chip-active` | Selected chip background |
| `--chip-active-text` | `#0f0f0f` | `text-chip-active-text` | Selected chip text |
| `--hover` | `rgba(255,255,255,0.10)` | `bg-hover` | Icon button, nav and list row hover |
| `--active` | `rgba(255,255,255,0.20)` | `bg-active` | Pressed state |
| `--text` | `#f1f1f1` | `text-text` | Primary text |
| `--text-secondary` | `#aaaaaa` | `text-text-secondary` | Metadata, channel names, secondary labels |
| `--border` | `#3f3f3f` | `border-border` | Input borders, outline buttons |
| `--divider` | `rgba(255,255,255,0.15)` | `border-divider`, `bg-divider` | Dividers, hairlines |
| `--accent` | `#ff0033` | `bg-accent`, `text-accent` | Mewtube red: logo, progress bar, notification badge, active tab underline |
| `--accent-hover` | `#d4002a` | `bg-accent-hover` | Pressed red |
| `--link` | `#3ea6ff` | `text-link`, `bg-link` | Links, signed-in accents, outlined Sign in button, hashtags, blue dialog text buttons, focus ring, checked checkboxes, toggles |
| `--search-bg` | `#121212` | `bg-search` | Search input background |
| `--search-border` | `#303030` | `border-search-border` | Search input and submit button border |
| `--search-button` | `#222222` | `bg-search-button` | Attached search submit button |
| `--search-button-hover` | `#303030` | `bg-search-button-hover` | Search submit button hover |
| `--skeleton` / `--skeleton-shine` | `#272727` / `#3f3f3f` | `.skeleton` | Loading placeholders |
| `--scrollbar` | `rgba(255,255,255,0.3)` | — | Scrollbar thumb |
| `--menu-shadow` | `0 4px 32px rgba(0,0,0,0.55)` | `shadow-menu` | Menus and drawer |

### Light theme (`html.light`)

| Token | Value |
| --- | --- |
| `--bg` | `#ffffff` |
| `--header-bg` | `rgba(255,255,255,0.96)` |
| `--elevated` | `#ffffff` |
| `--elevated-hover` | `#f2f2f2` |
| `--menu-bg` | `#ffffff` |
| `--chip` | `#f2f2f2` |
| `--chip-hover` | `#e5e5e5` |
| `--chip-active-bg` / `--chip-active-text` | `#0f0f0f` / `#ffffff` |
| `--hover` / `--active` | `rgba(0,0,0,0.05)` / `rgba(0,0,0,0.10)` |
| `--text` | `#0f0f0f` |
| `--text-secondary` | `#606060` |
| `--border` | `#d9d9d9` |
| `--divider` | `rgba(0,0,0,0.12)` |
| `--accent` / `--accent-hover` | `#ff0033` / `#d4002a` |
| `--link` | `#065fd4` (blue accents, text buttons, outlined Sign in) |
| `--search-bg` | `#ffffff` |
| `--search-border` / `--search-button` / `--search-button-hover` | `#cccccc` / `#f8f8f8` / `#f0f0f0` |
| `--skeleton` / `--skeleton-shine` | `#e5e5e5` / `#f5f5f5` |
| `--menu-shadow` | `0 4px 32px rgba(0,0,0,0.18)` |

Exception: the video player chrome (gradient, controls, settings menu, captions) is always dark with white text, in both themes.

### Theme switching

- `useTheme()` (`src/hooks/useTheme.ts`) reads the class on `<html>`, applies `dark` or `light`, writes `mewtube:theme` to localStorage and updates `<meta name="theme-color">`.
- `index.html` has a tiny inline script that reads `mewtube:theme` before first paint to avoid a flash. Keep the key name in sync.

## 2. Typography

- Font stack: `'Roboto', 'Arial', 'Helvetica Neue', system-ui, -apple-system, 'Segoe UI', sans-serif` (token `--app-font-sans`, exposed as `font-sans`). Roboto loads from Google Fonts in `index.html`; the fallbacks are close enough offline.
- Base body text: 14px / 20px.
- Weights: 400 regular, 500 medium (buttons, titles, labels), 700 bold (watch title, page headings, logo "tube").

| Element | Classes |
| --- | --- |
| Logo wordmark | `text-[18px] sm:text-[20px] font-bold tracking-[-0.055em]`, "Mew" regular, "tube" bold; mark 24px on phones, 28px from `sm` |
| Card title | `text-[15px] sm:text-base leading-[22px] font-medium line-clamp-2` |
| Card metadata | `text-[13px] sm:text-sm text-text-secondary` |
| Search result title | `text-[16px] leading-[22px] md:text-xl md:leading-7 font-medium line-clamp-2` |
| Search result snippet | `text-xs md:text-sm leading-5 text-text-secondary line-clamp-2` |
| Up next item title | `text-sm leading-5 font-medium line-clamp-2` |
| Up next metadata | `text-xs`/`text-text-secondary` |
| Watch title | `text-lg leading-6 font-bold sm:text-xl sm:leading-7` |
| Section heading ("Up next", "Comments") | Comments: `text-xl font-bold`; Up next: `text-base font-medium`; sidebar section: `text-base font-medium` |
| Page heading (feeds) | `text-2xl leading-8 font-bold` |
| Chip label | `text-sm font-medium` |
| Player time | `text-xs sm:text-[13px] font-medium tabular-nums` |
| Bottom nav label | `text-[10px] leading-3 font-medium` |
| Rail label | `text-[10px] leading-3 font-medium` |

Numbers (durations, counts, times) use `tabular-nums` so they do not jitter.

## 3. Spacing, radii and shadows

- Spacing scale: Tailwind default (4px steps). Common values: 2 (8px), 3 (12px), 4 (16px), 6 (24px).
- Thumbnail radius: `rounded-xl` = 12px (`--radius-thumb: 12px`). Up next thumbnails: `rounded-lg` (8px). Avatar: `rounded-full`. Chips: `rounded-lg` (8px). Buttons, pills, inputs, search bar: `rounded-full`. Description box, menus, drawer panel: `rounded-xl`. Cards/menus never use square corners.
- Sidebar item radius: `rounded-[10px]`.
- Duration badge: `rounded-[4px] bg-black/80 px-1 py-0.5 text-xs leading-[14px] font-medium text-white`.
- Focus ring: global `:focus-visible { outline: 2px solid var(--link); outline-offset: 2px; }`. Player controls use white rings.
- Motion: 100-200ms color/opacity transitions, `animate-fade-in` (150ms), `animate-pop-in` (120ms, menus), `animate-drawer-in` (200ms, mobile drawer). `prefers-reduced-motion` disables animations.
- Skeleton: `.skeleton` shimmer (1.4s) over `--skeleton` with a `--skeleton-shine` gradient sweep.

## 4. Layout measurements

| Element | Size |
| --- | --- |
| Header | 56px tall (`h-14`), sticky top, `z-50`, background `bg-bg`, horizontal padding 8px (<sm) / 16px (sm+) |
| Sidebar expanded | 240px (`w-60`), `sticky top-14 self-start`, height `calc(100dvh - 56px)`, `pt-3 pb-6` |
| Sidebar collapsed rail | 72px (`w-[72px]`) |
| Sidebar item (expanded) | 40px tall, `mx-3 px-3`, gap 24px between 24px icon and label |
| Sidebar item (rail) | column, icon 24px, label 10px, `py-4` |
| Mobile drawer | 240px wide, `max-w-[82vw]`, backdrop `bg-black/60` |
| Bottom navigation | 56px tall (`h-14`), 5 equal columns, fixed bottom, `z-50`, safe-area padding |
| Search pill | 40px tall, `rounded-l-full` input + 64px `rounded-r-full` submit button (`w-16`), `max-w-[600px]`; at `xl` (1280px+) the whole row is absolutely centered in the header at 600px. Mic 40px round button with 16px gap, shown from `xl` when signed in / from 1360px when signed out (always visible at 1440px). From `sm` to `xl` the row is centered in the space between the left and right controls. |
| Header right controls | Create pill 36px tall with 24px plus (icon-only 40px from `sm` to `lg`, hidden below `sm`); bell, theme and menu are 40px round icon buttons; bell hidden below `sm`; account avatar 32px in a 40px hit area; Sign in outline pill 36px tall with 24px icon and text at all widths |
| Category bar | 56px tall (`h-14`) plus 1px bottom border on Home, sticky at `top-14`; edge fade buttons 64px wide with a 36px round chevron; chips 32px tall (`h-8`), `px-3 rounded-lg`, 12px gap, 16px side padding |
| Home grid | `grid-cols-1` below 600px; `repeat(auto-fill, minmax(min(100%, 232px), 1fr))` from 600px; `gap-x-4` (16px), `gap-y-10` (40px); page gutters `px-4` (16px); max width 2200px |
| Video card | thumbnail 16:9 `rounded-xl`; below: `mt-3`, 36px avatar, 12px gap, 36px menu trigger at the top right of the title |
| Results page | max width 1100px, 16px gutters; rows gap 16px; desktop thumbnail 360px wide (16:9) + 16px gap; channel avatar 136px desktop / 80px phone |
| Card overflow menu | 256px (`w-64`), `rounded-xl`, `bg-menu` #282828, `py-1.5`; each row 40px (`h-10`), `px-4`, 20px icon, 16px gap |
| Watch page | max width 1750px; below `xl` single column; at `xl` (1280px+) main column (player up to 1100px) + 390px Up next column with 24px gap; page padding `xl:px-4 xl:pt-5 2xl:px-6` |
| Player controls | bottom gradient `pt-14`, progress hit area 16px tall (bar 3px, 5px on hover; buffered white/45, played accent red, scrubber dot), control buttons 36px (40px sm+), time `text-xs sm:text-[13px]`, volume hover slider 56px track with white fill and round thumb, settings popup 288px wide height-clamped inside the player on desktop and a fixed bottom sheet (above the bottom nav) on phones |
| Watch action pills | 36px tall (`h-9`), `rounded-full`, `bg-chip` (#272727 dark / #f2f2f2 light), `text-sm font-medium`, 18px icons; Like|Dislike joined pill with divider; one row with the channel at 1440px, sideways scroll on phones |
| Description box | `rounded-xl bg-chip p-3 text-sm leading-5`, `...more` toggle, blue `text-link` hashtags, related strip with 12px rounded thumbnails |
| Comments | 40px avatars, @handle + age, Like/Dislike, Reply, three-dot menu, underline add-comment input, blue text submit/reply buttons, expandable one-level replies |
| Up next item | 168px thumbnail (16:9, rounded-lg), 8px gap, 2-line title, channel, views + time, three-dot menu; filter chips All / From the channel / Related / current topic |
| Dialogs | `bg-menu` rounded-xl border, max width 400-460px, dim `bg-black/60` backdrop, header + close, scrollable body, right-aligned footer with neutral Cancel and blue text primary |
| Channel page | banner 16:9 rounded-xl on phones / 6.2:1 rounded-2xl on desktop; avatar 80px / 160px overlapping the banner; name 28px / 36px bold; buttons 36px pills; tabs 48px tall with 2px underline active |
| Auth page card | max width 460px, `rounded-3xl`, `p-5 sm:p-8`, centered in the content area; inputs 48px tall |
| Account popover | 300px wide, `rounded-xl`, `p-2`, 10px below the trigger, right-aligned |
| Settings sections | max width 768px, stacked cards `rounded-2xl` with `p-4 sm:p-6` |
| Toast | bottom center, 80px above bottom on mobile (clears bottom nav), `rounded-lg bg-text text-bg px-4 py-3 text-sm font-medium` |

## 5. Responsive behavior

Breakpoints: `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536. The full matrix is in [AGENTS.md](../AGENTS.md#responsive-rules).

Key behaviors:

- Sidebar is persistent from 1024px (`lg`) and hidden below. Below 1024px the hamburger opens `MobileDrawer` (240px panel, dim backdrop, closes on outside click, Escape and navigation).
- The desktop search form is visible from 640px (`sm`) and becomes absolutely centered at `xl`. Below `sm` the header shows a search icon that opens a full-width search row inside the 56px header (back arrow, input, clear button, attached submit button).
- The bottom navigation and Create in the bottom bar are visible below 768px. The header Create button is icon-only from 640px and gets its "Create" label at 1024px.
- The watch page action row (`like/dislike`, Share, Save, Download) scrolls sideways on narrow screens with negative margins to bleed into the gutters.
- Home grid follows the available width with a 232px minimum card: 4 columns at 1440px with the 240px sidebar, 5 when the sidebar is the 72px rail or from 1536px expanded, 3 from 900px and at 1024px beside the expanded sidebar, 2 from 600px to about 783px, and 1 full-width card on phones.
- Category chips hide while scrolling down on phones (`max-width: 639px`) and return on scroll up or near the top.
- Theater mode on the watch page (only shown from 1280px) moves Up next below the main column and shows it in two columns from 640px.

## 6. Component specs

### Logo (`components/ui/Logo.tsx`)
Cat-eared play badge: two ear triangles and a 64x64 rounded rectangle in `--accent` with a white play triangle, drawn at 24px on phones and 28px from `sm`. Wordmark "Mewtube" at 18px/20px, `font-bold tracking-[-0.055em]` (Mew regular, tube bold). In demo mode a small `demo` superscript sits at the top right of the wordmark (`data-testid="demo-mode-badge"`). The logo always links to `/`.

### Header (`components/layout/Header.tsx`)
- Left: hamburger (40px, toggles sidebar or opens drawer) + logo. The left group is 240px wide from `lg` so the search bar centers cleanly at mid widths.
- Center: search pill with clear button (only when the query is not empty), attached 64px submit button with a distinct background, and mic button. Submitting navigates to `/results?search_query=...`. On `/results` the input mirrors the URL query. The mic shows a friendly toast because voice search is not built.
- Phone: the search icon opens a full-width row inside the header (back arrow, input, clear button, attached submit button). Submitting closes the row and shows results.
- Right: Create (links to `/upload`; pill with label at `lg`, 40px icon button from `sm`, hidden below `sm`), bell with red unread badge (hidden below `sm`), theme toggle, account button.
- Account button: "Sign in" outline pill with `text-link` border and 24px icon that links to `/signin` when signed out (text visible at all widths); 32px avatar that opens the account menu when signed in.

### Sidebar (`components/layout/Sidebar.tsx`, `navItems.ts`)
- Sections in order: primary (Home, Shorts, Subscriptions), followed by subscribed channel rows (24px avatars, up to 5 plus "Show more"/"Show less"), then "You" (Your channel, History, Playlists, Watch later, Liked videos), then "Explore" (Trending, Music, Gaming, News, Sports, Learning, Live, Fashion, Podcasts), then Settings, Report history and Help, then the small grey footer links and "© 2026 Mewtube". Dividers sit between sections.
- Signed out: the primary rows still show; the You section becomes "Sign in to like videos, comment, and subscribe." with an outlined blue "Sign in" button; Explore and footer stay available.
- "Your channel" links to the user's channel (created on first load through `ensureUserChannel`); subscribed channels refresh on navigation so a subscribe click shows up when the user returns to the page.
- Active item: `bg-hover` background, `aria-current="page"` and a filled icon for most rows (`fill-current`, stroke 2.25). Watch later and Liked videos are active when the `list` query is `WL` or `LL`.
- Collapse state is stored in `mewtube:ui:sidebar-collapsed`. The expanded sidebar is `sticky top-14`; the rail shows icon-above-label rows. In the drawer the same expanded content renders without its own scroll box.

### Category chips (`components/video/CategoryChips.tsx`)
- 32px tall buttons with `role="tab"` and `aria-selected`; active chip is `bg-chip-active text-chip-active-text` (near-white with dark text in dark theme, near-black with white text in light theme).
- Home uses a 56px bar sticky under the header (`sticky top-14`), with a bottom divider and negative gutters so it bleeds to the sidebar edge. Page padding is `px-4`.
- Desktop edge controls: 64px gradient fade areas with a 36px chevron circle, fading in only when the row can scroll that way (`canLeft` / `canRight` from scroll position and ResizeObserver). Clicking scrolls by about 65% of the visible row.
- On phones the bar translates up behind the header while scrolling down and returns on scroll up or near the top. Arrow keys move between chips. Scrollbar hidden (`.no-scrollbar`).
- Chips = database categories plus extra topic chips (Animation, Fitness, Nature, Study, Food, Web development, Film, Indie games) matched against title, description and tags.

### Video card (`components/video/VideoCard.tsx`)
- `VideoThumbnail` (shared by home cards and search rows): 16:9 link, `rounded-xl`, `overflow-hidden`, duration badge bottom right (hidden on desktop hover), visibility badge top left for non-public uploads, and a 4px red watched bar at the bottom when history progress exists.
- Desktop hover: gradient darkening, centered 48px play circle, and two 36px quick action buttons at the top right (Watch later, Add to queue). The overlay lets clicks fall through to the watch link; only the visible buttons take pointer events. After 550ms hover on a hover-capable device, a muted looping `<video>` preview starts over the thumbnail (`readyState` check in QA).
- Body: 36px avatar linking to the channel, title + 36px menu trigger on the first row, channel name + verified badge, `views • age`. Title 15px/22px on phones, 16px on larger screens.
- The watched bar comes from `useWatchProgress()` (signed-in history, percent > 0.5, capped at 100).
- No image zoom or layout shift on hover.

### Video player (`components/video/VideoPlayer.tsx`)
- HTML5 `<video>` with `preload="metadata"`, `playsInline`, custom controls, always-dark chrome in both themes.
- Top-level overlays: buffering spinner, center Play/Replay button (56px phone / 68px desktop) when paused/ended, seek flash pill ("+10 seconds"), captions placeholder, error overlay with "Try again".
- Bottom gradient: progress bar (buffered white/45, played accent red, round scrubber dot on hover/focus, time tooltip follows the pointer), then the controls row: Play/Pause, Next, volume (mute button + slider that expands on hover/focus on desktop, hidden on phones), `0:12 / 3:45` time, spacer, CC toggle, settings, miniplayer (sm+), theater (xl+), fullscreen.
- Settings popup: Autoplay switch (`player-settings-autoplay`), playback speed list 0.25x-2x (`player-speed-<rate>`, active row check), quality list Auto/1080p/720p/480p/360p (`player-quality-<id>`), Subtitles/CC (`player-settings-captions`). Height is clamped to stay inside the player/viewport on desktop; on phones it is a fixed bottom sheet above the bottom nav. Closes on Escape, outside click or the gear.
- Auto-hide: controls hide after 2.8s while playing without pointer movement; they reappear on mouse move, touch, pause, end, keyboard focus or when the settings menu is open. Hidden controls do not intercept clicks.
- Miniplayer detaches the player to a 400px fixed card; theater callback is owned by `WatchPage`.
- `onNext` plays the queue or next recommendation; `onEnded` is handled by `WatchPage` for autoplay.
- Duration comes from the video metadata; `durationHint` is shown until it loads.
- Keyboard shortcuts (ignored while typing in inputs, textareas, selects or contenteditable, and when Ctrl/Cmd/Alt is held):

| Key | Action |
| --- | --- |
| `Space` / `K` | Play or pause (Space keeps native behavior when a button or link is focused) |
| `J` / `L` | Back / forward 10 seconds (shows a flash pill) |
| `←` / `→` | Back / forward 5 seconds |
| `↑` / `↓` | Volume +5% / -5% |
| `M` | Mute / unmute |
| `F` | Fullscreen (falls back to iOS video fullscreen) |
| `0`-`9` | Jump to 0%-90% of the video |
| `Home` / `End` (progress bar focused) | Start / end |

- The theater toggle callback is owned by `WatchPage` (`theater` state); the layout switch happens there.

### Watch page (`pages/WatchPage.tsx`)
- Two columns at `xl`: player + info on the left, 390px Up next on the right with a 24px gap. Title is 20px bold.
- Channel/actions row: 40px avatar, name + verified, `@handle • subscribers`, Subscribe/Subscribed (solid white/black vs grey chip), then the joined Like|Dislike pill with count, Share, Save, Download and a three-dot More menu. On phones the action pills scroll sideways under the channel row.
- Save opens `PlaylistPicker` (checkbox list; signed out shows a sign-in prompt); Share opens `ShareDialog` (link, copy, share targets); Download opens `DownloadDialog` (quality rows and availability note). All use the shared rounded `Dialog`, close on Escape/backdrop, use neutral Cancel and blue text primary buttons.
- Like/dislike updates optimistically with rollback and a filled thumb when active; signed out shows toast "Sign in to like videos". Subscribe, comments and Save follow the same pattern.
- Description box: `bg-chip` rounded-xl, views + age + blue hashtags, collapsed 2 lines with `...more`, expanded publish date/category, plus a horizontal related strip when recommendations exist.
- Comments: `N Comments` + sort chip menu (Top / Newest), signed-in underline input, each comment shows 40px avatar, `@handle`, time, text, Like/Dislike counts, Reply, three-dot menu (Copy link / Report), replies toggle ("N replies" / "Hide replies") and a working reply composer.
- Up next: filter chips All / From the channel / Related / current topic (`up-next-chip-*`), heading + Autoplay switch (persisted in `mewtube:ui:autoplay`), horizontal recommendation cards (168px thumbnail, menu button). Shorts are excluded from recommendations.

### Auth pages (`pages/SignInPage.tsx`, `pages/SignUpPage.tsx`, `features/auth/AuthCard.tsx`)
- Centered `rounded-3xl` card with the Mewtube logo, title, subtitle, then the form. Inputs are 48px tall with a blue focus ring; password inputs have a show/hide eye button.
- `/signin`: demo banner + white "Demo sign in" pill + "or continue with email" divider (demo mode only), Email and Password fields, error box, "Create account" link on the left and blue "Sign in" pill on the right. Signed-in users see a "You're signed in" card with Continue, Settings and Sign out.
- `/signup`: demo banner, Display name, Email, Password, Confirm password, error box, "Sign in instead" link and blue "Create account" pill. In Supabase mode, a submitted sign-up that needs email confirmation shows a "Check your email" panel with a resend button. In demo mode a secondary "Just looking? Demo sign in" button is shown.
- Both pages accept `?next=/path` (relative app paths only) and return there after success.

### Account menu (`features/auth/AuthMenu.tsx`)
- Signed out: a link to `/signin` (no popover).
- Signed in: avatar button (32px) opens a 300px menu with a 40px avatar, name, email, "Your page", "Settings", a demo-mode note in demo mode, and "Sign out". Closes on outside click, Escape, or after choosing an item.

### Settings page (`pages/SettingsPage.tsx`)
- Stacked cards: Account (avatar, name, email, display name + avatar URL inputs with Save profile, Sign out, link to Your page; signed-out state shows Sign in / Create account), Appearance (Dark/Light radio cards), Playback (autoplay switch, default speed select), Notifications (three switches), Supabase connection (status pill, data mode, project host, sign-in method, env var state, setup steps in demo mode), and Demo data (Reset demo data with a confirm dialog).
- Toggles are 44x24px pills with `role="switch"` and blue `bg-link` when on; the active theme card uses a neutral border + `bg-chip` and text-colored check mark. Reset demo data and error states use neutral/text buttons instead of red fills. Changes save immediately and show a toast where useful.

### Toasts (`features/toast/ToastProvider.tsx`)
Single bottom-center snackbar (`bg-text text-bg`), auto-dismiss after 2.6s, `role="status"`, `data-testid="toast"`. Use `useToast().showToast(message)`.

### Video overflow menu (`components/video/VideoMenu.tsx`)
36px round trigger (`data-testid="video-menu-button"`) opening a 256px menu (`data-testid="video-menu"`, `bg-menu` #282828, `rounded-xl`, shadow) with 40px rows: Save to Watch later, Save to playlist, Share, Not interested, Don't recommend channel, Report (`menu-save-watch-later`, `menu-save-playlist`, `menu-share`, `menu-not-interested`, `menu-dont-recommend`, `menu-report`). Save to playlist opens `PlaylistPicker`, which renders outside the menu's click blocker. "Don't recommend channel" hides the channel's videos in this browser (`mewtube:ui:hidden-channels`). Closes on outside click, Escape and action.

### Search results (`pages/ResultsPage.tsx`)
- Filter chips: All, Videos, Shorts, Channels, Playlists (`search-filter-<id>`); sort chips Newest and Popular (`search-sort-newest`, `search-sort-views`) on video tabs. A new query resets to All + Newest.
- All/Videos: one 1100px column of `VideoRow` rows (360px thumbnail left on desktop; full-width thumbnail then 36px avatar + text on phones; 20px title, 24px channel avatar line, views • age, 2-line snippet, three-dot menu).
- Shorts: vertical 9:16 cards in a 2/3/4/5-column grid, linking to `/shorts/:id`.
- Channels: rows with 136px/80px avatar, name + verified, `handle • N subscribers`, 2-line description and a Subscribe/Subscribed pill; subscription state and count update optimistically and roll back on error.
- Playlists: stacked-thumbnail row with play circle and count badge, title, `Playlist • N videos` and description; includes Watch later, Liked videos and the user's playlists that contain at least one video. Signed out shows a friendly empty state that mentions signing in.
- Empty results and empty tabs show `EmptyState` with the query in the title. Loading shows row/card/channel/playlist skeletons.

### Playlist picker (`features/playlists/PlaylistPicker.tsx`)
Centered `Dialog` (`playlist-picker`) titled "Save video to…" with checkbox rows: Watch later (`picker-watch-later`) and one row per custom playlist (`picker-playlist-row`), plus a create-new field (`picker-new-playlist-input`, `picker-create-playlist`) and Cancel / Done footer buttons (`picker-cancel`, `picker-done`). Checked boxes are blue (`bg-link text-bg`). Signed-out users see "Sign in to save videos to a playlist" with Cancel / Sign in (`picker-sign-in`). Escape and backdrop close it.

### Queue panel (`features/queue/QueuePanel.tsx`)
Card below the player (`queue-panel`) listing queued videos (`queue-item`) with remove (`queue-remove`) and Clear queue (`queue-clear`). Hidden when the queue has no other videos.

### Empty states (`components/ui/EmptyState.tsx`)
Centered: 80px circular chip with an icon, title (20-24px medium), optional description (14px secondary) and an optional action (usually a 36px pill button).

## 7. Interaction patterns

- Links are real `<Link>` elements; buttons are `<button type="button">` unless they submit a form.
- Hover reveals only secondary controls. Primary actions are always visible.
- Optimistic UI with rollback + toast on repository errors (likes, subscriptions, save, comments).
- Destructive or unavailable actions never silently fail: they show a toast that explains what is missing and, when relevant, asks the user to sign in.
- Loading: skeletons that match the final layout (grid, watch page, up next, comments, chips). No spinners on pages; only the player uses a spinner for buffering.
- Everything is keyboard reachable. Menus close with Escape. The mobile drawer traps scroll (body overflow hidden) while open.
- Tooltips: native `title` plus `aria-label` on icon-only buttons.

## 8. Iconography

- lucide-react only, stroke icons, `strokeWidth` 1.75 for inactive nav items and 2 for active ones. Default sizes: 24 (header/nav), 22 (player secondary), 20 (compact buttons, thumbs, search), 18 (quick actions, player settings rows), 14 (verified badge), 12-14 (small badges).
- Verified badge: `BadgeCheck` with `fill-text-secondary` and `stroke-bg` so the check is cut out of a filled circle.
- Icon-only controls always have an `aria-label` (via `IconButton`'s `label` prop).

## 9. Data attributes for QA

| Test id | Element |
| --- | --- |
| `header`, `logo`, `demo-mode-badge`, `menu-button`, `theme-toggle` | Header |
| `search-input`, `search-button`, `search-clear-button`, `mobile-search-button`, `mobile-search-input`, `mobile-search-close` | Search in header |
| `create-button`, `notifications-button`, `sign-in-button`, `account-menu-button`, `auth-menu`, `sign-out-button` | Create + account |
| `signin-page`, `signup-page`, `auth-name-input`, `auth-email-input`, `auth-password-input`, `auth-confirm-password-input`, `auth-submit-button`, `auth-error`, `demo-sign-in-button`, `signin-create-account-link`, `signup-signin-link`, `signin-continue-button`, `resend-confirmation-button` | Auth pages |
| `settings-page`, `settings-account`, `settings-display-name`, `settings-avatar-url`, `settings-save-profile`, `settings-sign-in-link`, `settings-appearance`, `settings-theme-dark`, `settings-theme-light`, `settings-playback`, `settings-autoplay`, `settings-playback-speed`, `settings-notifications`, `settings-notify-subscriptions`, `settings-notify-comments`, `settings-notify-email`, `settings-connection`, `settings-connection-status`, `settings-connection-host`, `settings-demo-data`, `settings-reset-demo`, `you-settings-link` | Settings |
| `sidebar`, `sidebar-rail`, `nav-<id>` (home, shorts, subscriptions, your-channel, history, playlists, watch-later, liked, settings, reports, help, trending, music, gaming, news, sports, learning, live, fashion, podcasts), `nav-channel-<channelId>`, `sidebar-subs-toggle`, `sidebar-sign-in` | Sidebar |
| `mobile-nav`, `mobile-nav-<id>` (home, shorts, create, subscriptions, you), `mobile-drawer`, `drawer-backdrop`, `drawer-close` | Mobile navigation |
| `category-chips`, `category-chip-<id>` (category ids plus `topic-*`), `category-chip-all` | Home chips |
| `video-grid`, `video-grid-loading`, `video-card`, `video-card-skeleton`, `video-thumbnail-link`, `video-title-link`, `video-thumbnail-overlay`, `video-preview`, `video-progress`, `quick-watch-later`, `quick-add-queue` | Grid, cards and thumbnail hover (cards also carry `data-video-id`) |
| `video-menu`, `video-menu-button`, `menu-save-watch-later`, `menu-save-playlist`, `menu-share`, `menu-not-interested`, `menu-dont-recommend`, `menu-report` | Card overflow menu |
| `results-page`, `results-summary`, `results-loading`, `search-filters`, `search-filter-<all\|videos\|shorts\|channels\|playlists>`, `search-sort-<newest\|views>`, `video-results`, `video-row`, `video-row-title`, `short-result-card`, `shorts-results`, `channel-results`, `channel-result-row`, `search-channel-subscribe`, `playlist-results`, `playlist-result-row` | Results page |
| `empty-state`, `toast`, `coming-soon-page` | Shared |
| `watch-page`, `watch-title`, `channel-subscribers`, `subscribe-button`, `like-button`, `like-count`, `dislike-button`, `share-button`, `save-button`, `download-button`, `watch-more-button`, `watch-more-menu`, `description-box`, `description-text`, `description-toggle`, `description-hashtags`, `description-related-strip` | Watch page |
| `video-player`, `video-element`, `player-controls`, `player-center-play`, `player-play-toggle`, `player-next`, `player-progress`, `player-progress-buffered`, `player-progress-played`, `player-progress-thumb`, `player-mute`, `player-volume`, `player-volume-fill`, `player-time`, `player-cc`, `player-settings`, `player-settings-menu`, `player-settings-autoplay`, `player-speed-<rate>`, `player-quality-<id>`, `player-settings-captions`, `player-miniplayer`, `player-theater`, `player-fullscreen`, `captions-placeholder` | Video player |
| `up-next`, `up-next-chips`, `up-next-chip-<all\|channel\|related\|topic>`, `up-next-item`, `up-next-empty`, `autoplay-toggle` | Up next |
| `comments-section`, `comment-sort-button`, `comment-sort-menu`, `comment-sort-<top\|newest>`, `add-comment-trigger`, `add-comment-input`, `add-comment-submit`, `comment`, `comment-reply`, `comment-reply-button`, `comment-reply-input`, `comment-reply-submit`, `comment-replies-toggle`, `comment-menu-button`, `comment-menu` | Comments |
| `share-dialog`, `share-link-input`, `share-copy-button`, `share-dialog-cancel`, `share-dialog-close`, `download-dialog`, `download-dialog-cancel`, `download-dialog-ok`, `playlist-picker`, `picker-watch-later`, `picker-playlist-row`, `picker-new-playlist-input`, `picker-create-playlist`, `picker-cancel`, `picker-done`, `picker-sign-in` | Dialogs |
| `channel-page`, `channel-handle`, `channel-subscribers-count`, `channel-subscribe-button`, `channel-join-button`, `channel-bell-button`, `channel-links-button`, `channel-tab-<home\|videos\|shorts\|live\|playlists\|community\|about>`, `channel-home-tab`, `channel-featured-link` | Channel page |
| `shorts-page`, `shorts-scroller`, `short-slide`, `short-video`, `short-progress`, `short-play-overlay`, `shorts-like`, `shorts-dislike`, `shorts-comments`, `shorts-share`, `shorts-mute`, `shorts-up`, `shorts-down` | Shorts |

## 10. Logo usage

- Mark only: 28px in the header, any size for favicons and app icons (`public/favicon.svg` is the 64px source).
- Full logo: header, mobile drawer header. Minimum clear space: the height of the play triangle.
- Do not place the logo on the accent red background. It is red on `--bg` only.
- "Mewtube" is always one word with a capital M. Never "YouTube" or "MewTube".
