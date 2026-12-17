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
| `--link` | `#3ea6ff` | `text-link`, `bg-link` | Links, Sign in button, hashtags, focus ring |
| `--search-bg` | `#121212` | `bg-search` | Search input background |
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
| `--link` | `#065fd4` |
| `--search-bg` | `#ffffff` |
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
| Logo wordmark | `text-[20px] font-bold tracking-[-0.05em]`, "Mew" regular, "tube" bold |
| Card title | `text-[15px] sm:text-base leading-[22px] font-medium line-clamp-2` |
| Card metadata | `text-sm text-text-secondary` |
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
| Header | 56px tall (`h-14`), sticky top, `z-50`, horizontal padding 8px (<sm) / 16px (sm+) |
| Sidebar expanded | 240px (`w-60`), sticky below header, height `calc(100dvh - 56px)`, `pt-3 pb-6` |
| Sidebar collapsed rail | 72px (`w-[72px]`) |
| Sidebar item (expanded) | 40px tall, `mx-3 px-3`, gap 24px between 24px icon and label |
| Sidebar item (rail) | column, icon 24px, label 10px, `py-4` |
| Mobile drawer | 240px wide, `max-w-[82vw]`, backdrop `bg-black/60` |
| Bottom navigation | 56px tall (`h-14`), 5 equal columns, fixed bottom, `z-50`, safe-area padding |
| Search pill | 40px tall, `rounded-l-full` input + 64px `rounded-r-full` button, `max-w-[600px]`, mic 40px round button with 16px gap |
| Header right controls | Create pill 36px tall; bell, theme and menu are 40px round icon buttons; account avatar 32px |
| Category chips | 32px tall (`h-8`), `px-3 rounded-lg`, 12px gap, horizontally scrolling |
| Home grid | 1 col (<640), 2 (sm), 3 (lg), 4 (2xl); `gap-x-4 gap-y-8`, `lg:gap-y-10`; page gutters `px-3 sm:px-4 lg:px-6`; max width 2200px |
| Video card | thumbnail 16:9; below: `mt-3`, 36px avatar, 12px gap, content right padding for the menu button |
| Results page | max width 1100px |
| Watch page | max width 1750px; below `xl` single column; at `xl` (1280px+) main column + 402px Up next column with 24px gap; page padding `xl:px-6 xl:pt-6` |
| Player controls | bottom gradient `pt-14`, progress hit area 16px tall (bar 4px, 5px on hover), control buttons 36px (40px sm+), settings menu 256px wide above the gear |
| Description box | `rounded-xl bg-chip p-3 text-sm leading-5` |
| Comments | 40px avatars, textarea with bottom border, 20px gap between comments |
| Up next item | 160px (168px sm+) thumbnail, 8px gap, 2-line title |
| Auth page card | max width 460px, `rounded-3xl`, `p-5 sm:p-8`, centered in the content area; inputs 48px tall |
| Account popover | 300px wide, `rounded-xl`, `p-2`, 10px below the trigger, right-aligned |
| Settings sections | max width 768px, stacked cards `rounded-2xl` with `p-4 sm:p-6` |
| Toast | bottom center, 80px above bottom on mobile (clears bottom nav), `rounded-lg bg-text text-bg px-4 py-3 text-sm font-medium` |

## 5. Responsive behavior

Breakpoints: `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536. The full matrix is in [AGENTS.md](../AGENTS.md#responsive-rules).

Key behaviors:

- Sidebar is persistent from 1024px (`lg`) and hidden below. Below 1024px the hamburger opens `MobileDrawer`.
- The desktop search form is visible from 768px (`md`). Below that the header shows a search icon that opens `/results`, which has its own search bar.
- The bottom navigation and Create in the bottom bar are visible below 768px. The header Create button appears from 640px.
- The watch page action row (`like/dislike`, Share, Save, Download) scrolls sideways on narrow screens with negative margins to bleed into the gutters.
- Home grid columns: 1 / 2 / 3 / 4 at base / sm / lg / 2xl.
- Theater mode on the watch page (only shown from 1280px) moves Up next below the main column and shows it in two columns from 640px.

## 6. Component specs

### Logo (`components/ui/Logo.tsx`)
Cat-eared play badge: two ear triangles and a 64x64 rounded rectangle in `--accent` with a white play triangle, drawn at 28px. Wordmark "Mewtube" (Mew regular, tube bold). In demo mode a small `demo` superscript sits at the top right of the wordmark (`data-testid="demo-mode-badge"`). The logo always links to `/`.

### Header (`components/layout/Header.tsx`)
- Left: hamburger (40px, toggles sidebar or opens drawer) + logo.
- Center: search pill with clear button (only when the query is not empty) and search button; mic button from `lg`. Submitting navigates to `/results?search_query=...`. On `/results` the input mirrors the URL query.
- Right: Create (links to `/upload`), bell with red unread badge (hidden below `sm`), theme toggle, account button.
- Account button: "Sign in" outline pill with `text-link` border that links to `/signin` when signed out; 32px avatar that opens the account menu when signed in.

### Sidebar (`components/layout/Sidebar.tsx`, `navItems.ts`)
- Sections: primary (Home, Shorts, Subscriptions), "You" (You, History, Playlists, Watch later, Liked videos, Library, Settings), "Explore" (Trending, Music, Gaming, News, Sports, Learning). Dividers between sections; footer text links in the expanded desktop view.
- Active item: `bg-hover` background plus `aria-current="page"`. Watch later and Liked videos are active when the `list` query is `WL` or `LL`.
- Collapse state is stored in `mewtube:ui:sidebar-collapsed`.

### Category chips (`components/video/CategoryChips.tsx`)
- 32px tall buttons with `role="tab"` and `aria-selected`; active chip is light with dark text.
- Sticky under the header on Home (`sticky top-14`), flush with the page gutters by using negative margins.
- Arrow keys move between chips. Scrollbar hidden (`.no-scrollbar`).

### Video card (`components/video/VideoCard.tsx`)
- Thumbnail link (16:9, `rounded-xl`, `overflow-hidden`), duration badge bottom right, hidden on desktop hover so the quick actions can take its place.
- Desktop hover quick actions: "Add to queue" (toast only for now) and "Save to Watch later" (toggles watch later through the repository; asks to sign in when signed out).
- Body: 36px avatar (links to `/channel/:id`, placeholder page), 2-line title link, channel name + verified badge, `views • age`.
- Overflow button (`MoreVertical`): always visible below `lg`, revealed on hover/focus on desktop. Shows a toast for now.
- No image zoom or layout shift on hover.

### Video player (`components/video/VideoPlayer.tsx`)
- HTML5 `<video>` with `preload="metadata"`, `playsInline`, custom controls.
- Top-level overlays: buffering spinner, center Play/Replay button when paused/ended, seek flash pill ("+10 seconds"), captions placeholder, error overlay with "Try again".
- Bottom gradient: progress bar (buffered in white/45, played in accent red, thumb appears on hover, time tooltip follows the pointer), then the controls row: Play/Pause, volume (mute button + slider that expands on hover/focus), `current / total`, spacer, CC toggle, settings, theater (xl+), fullscreen.
- Settings menu: playback speed (0.25x-2x, 8 buttons, active is white), Subtitles/CC toggle, read-only "Quality: 720p HD (sample)".
- Auto-hide: controls hide after 2.8s while playing without pointer movement; they reappear on mouse move, touch, pause, end, focus, or when the settings menu is open.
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
- Info column: title, channel row (40px avatar, name + verified, subscriber count, Subscribe/Subscribed button), actions row (like/dislike pill with count, Share, Save, Download), description box, comments.
- Like/dislike updates optimistically; signed out shows the toast "Sign in to like videos". Subscribe, Save and comments follow the same pattern.
- Share copies the page URL with the Clipboard API. Download shows "Downloads are not available yet".
- Description box: first lines are views, age and up to 3 hashtags; collapsed to 2 lines with "Show more". Short descriptions (<= 150 chars and no tags) are always expanded. Expanded adds the publish date and category.
- Comments: "N Comments" heading, "Sort by" button (toast), add-comment input (signed out: "Sign in to add a comment…"), list with avatar, name, age, text and like/dislike/Reply placeholders.
- Up next: heading + Autoplay switch (persisted in `mewtube:ui:autoplay`), compact items with menu button on hover.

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
- Toggles are 44x24px pills with `role="switch"`; active theme card uses a blue border and check mark. Changes save immediately and show a toast where useful.

### Toasts (`features/toast/ToastProvider.tsx`)
Single bottom-center snackbar (`bg-text text-bg`), auto-dismiss after 2.6s, `role="status"`, `data-testid="toast"`. Use `useToast().showToast(message)`.

### Video overflow menu (`components/video/VideoMenu.tsx`)
36px round trigger (`data-testid="video-menu-button"`) opening a 5-row menu (`data-testid="video-menu"`): Save to Watch later, Add to queue, Share, Not interested, Report (`menu-save-watch-later`, `menu-add-queue`, `menu-share`, `menu-not-interested`, `menu-report`). Closes on outside click, Escape and action.

### Playlist picker (`features/playlists/PlaylistPicker.tsx`)
Centered dialog (`playlist-picker`) titled "Save video to…" with a Watch later toggle (`picker-watch-later`), one row per custom playlist (`picker-playlist-row`), and a create-new field (`picker-new-playlist-input`, `picker-create-playlist`). The dialog closes on Escape, backdrop click or outside click.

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
| `search-input`, `search-button`, `search-clear-button`, `mobile-search-button` | Search in header |
| `create-button`, `notifications-button`, `sign-in-button`, `account-menu-button`, `auth-menu`, `sign-out-button` | Create + account |
| `signin-page`, `signup-page`, `auth-name-input`, `auth-email-input`, `auth-password-input`, `auth-confirm-password-input`, `auth-submit-button`, `auth-error`, `demo-sign-in-button`, `signin-create-account-link`, `signup-signin-link`, `signin-continue-button`, `resend-confirmation-button` | Auth pages |
| `settings-page`, `settings-account`, `settings-display-name`, `settings-avatar-url`, `settings-save-profile`, `settings-sign-in-link`, `settings-appearance`, `settings-theme-dark`, `settings-theme-light`, `settings-playback`, `settings-autoplay`, `settings-playback-speed`, `settings-notifications`, `settings-notify-subscriptions`, `settings-notify-comments`, `settings-notify-email`, `settings-connection`, `settings-connection-status`, `settings-connection-host`, `settings-demo-data`, `settings-reset-demo`, `you-settings-link` | Settings |
| `sidebar`, `sidebar-rail`, `nav-<id>` (home, shorts, subscriptions, you, history, playlists, watch-later, liked, library, settings, trending, music, gaming, news, sports, learning) | Sidebar |
| `mobile-nav`, `mobile-nav-<id>` (home, shorts, create, subscriptions, you), `mobile-drawer`, `drawer-backdrop`, `drawer-close` | Mobile navigation |
| `category-chips`, `category-chip-<id>` | Home chips |
| `video-grid`, `video-grid-loading`, `video-card`, `video-card-skeleton`, `video-thumbnail-link`, `video-title-link` | Grid and cards (cards also carry `data-video-id`) |
| `results-summary`, `mobile-search-input` | Results page |
| `empty-state`, `toast`, `coming-soon-page` | Shared |
| `watch-page`, `watch-title`, `channel-subscribers`, `subscribe-button`, `like-button`, `like-count`, `dislike-button`, `share-button`, `save-button`, `download-button`, `description-box`, `description-text`, `description-toggle` | Watch page |
| `video-player`, `video-element`, `player-controls`, `player-center-play`, `player-play-toggle`, `player-progress`, `player-progress-played`, `player-mute`, `player-volume`, `player-time`, `player-cc`, `player-settings`, `player-settings-menu`, `player-speed-<rate>`, `player-settings-captions`, `player-theater`, `player-fullscreen`, `captions-placeholder` | Video player |
| `up-next`, `up-next-item`, `autoplay-toggle` | Up next |
| `comments-section`, `add-comment-trigger`, `add-comment-input`, `add-comment-submit`, `comment` | Comments |

## 10. Logo usage

- Mark only: 28px in the header, any size for favicons and app icons (`public/favicon.svg` is the 64px source).
- Full logo: header, mobile drawer header. Minimum clear space: the height of the play triangle.
- Do not place the logo on the accent red background. It is red on `--bg` only.
- "Mewtube" is always one word with a capital M. Never "YouTube" or "MewTube".
