# Mewtube design system

Mewtube follows YouTube's visual language: dark UI by default, dense information, 12px rounded 16:9 thumbnails, 32px category chips, and a 56px header. All tokens live in `src/styles/index.css` and are mapped to Tailwind utilities. Use the utilities, not raw color values.

## 1. Color tokens

### Dark theme (default)

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#0f0f0f` | Page and sidebar background |
| `--header-bg` | `rgba(15,15,15,0.96)` | Sticky header |
| `--elevated` | `#212121` | Elevated surfaces |
| `--chip` | `#272727` | Chips, pills, description box, icon buttons |
| `--chip-hover` | `#3f3f3f` | Chip and pill hover |
| `--chip-active-bg` | `#f1f1f1` | Selected chip background |
| `--chip-active-text` | `#0f0f0f` | Selected chip text |
| `--hover` | `rgba(255,255,255,0.10)` | Hover state |
| `--text` | `#f1f1f1` | Primary text |
| `--text-secondary` | `#aaaaaa` | Metadata and secondary labels |
| `--border` | `#3f3f3f` | Input borders |
| `--accent` | `#ff0033` | Mewtube red: logo, progress bar, badge, active tab |
| `--link` | `#3ea6ff` | Links, signed-in accents, blue buttons |
| `--search-bg` | `#121212` | Search input background |
| `--search-border` | `#303030` | Search border |
| `--search-button` | `#222222` | Search submit button |
| `--skeleton` | `#272727` | Loading placeholders |

### Light theme

| Token | Value |
| --- | --- |
| `--bg` | `#ffffff` |
| `--elevated` | `#ffffff` |
| `--chip` | `#f2f2f2` |
| `--chip-hover` | `#e5e5e5` |
| `--chip-active-bg` | `#0f0f0f` |
| `--chip-active-text` | `#ffffff` |
| `--hover` | `rgba(0,0,0,0.05)` |
| `--text` | `#0f0f0f` |
| `--text-secondary` | `#606060` |
| `--border` | `#d9d9d9` |
| `--accent` | `#ff0033` |
| `--link` | `#065fd4` |
| `--search-bg` | `#ffffff` |
| `--search-border` | `#cccccc` |
| `--search-button` | `#f8f8f8` |

The video player chrome is always dark with white text in both themes.

Theme switching uses `useTheme()` in `src/hooks/useTheme.ts`. It stores `mewtube:theme` in localStorage and updates the `html` class.

## 2. Typography

Font stack: `'Roboto', 'Arial', 'Helvetica Neue', system-ui, -apple-system, 'Segoe UI', sans-serif`.

- Base body text: 14px / 20px.
- Weights: 400 regular, 500 medium, 700 bold.
- Card title: 15px to 16px, medium, two lines max.
- Card metadata: 13px to 14px, secondary color.
- Watch title: 18px to 20px, bold.
- Page heading: 24px, bold.
- Chip label: 14px, medium.

Numbers use `tabular-nums` so they do not jitter.

## 3. Spacing, radii, and shadows

- Spacing uses Tailwind's default 4px steps.
- Thumbnail radius: 12px.
- Up next thumbnail radius: 8px.
- Avatar: full circle.
- Chips: 8px radius.
- Buttons, pills, inputs, search bar: full circle.
- Description box, menus, drawer: 12px radius.
- Sidebar item radius: 10px.
- Focus ring: 2px solid link color, 2px offset.

Motion is 100-200ms for colors and opacity. Animations disable when `prefers-reduced-motion` is set.

## 4. Layout measurements

| Element | Size |
| --- | --- |
| Header | 56px tall, sticky, z-50 |
| Sidebar expanded | 240px wide |
| Sidebar collapsed rail | 72px wide |
| Sidebar item | 40px tall |
| Thumbnail | 16:9, 12px radius |
| Card avatar | 36px |
| Chips | 32px high |

Breakpoints are Tailwind defaults: `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px, `2xl` 1536px.

Responsive rules:

- Below 640px: hidden sidebar with drawer, bottom nav visible, one grid column.
- 640-767px: drawer sidebar, two grid columns.
- 768-1023px: drawer sidebar, two grid columns.
- 1024px and up: persistent sidebar, three or more columns.
- Home grid follows available width with a 232px minimum column size.

## 5. Components

Shared UI lives in `src/components/ui/`. Layout lives in `src/components/layout/`. Video-specific parts live in `src/components/video/`.

Use named exports, typed props, and design tokens. Icons come from `lucide-react` only.

Key controls keep `data-testid` and `aria-label` where there is no text. See the component files for the exact names.

## 6. Responsive rules for pages

- Below `md`, add bottom padding (`pb-16`) so content is not hidden behind the bottom navigation.
- Wide rows scroll horizontally with `no-scrollbar` instead of wrapping.
- Never use a fixed pixel width without `max-w-full` or `min-w-0` on the flex parent.

For more detail on tokens, see `src/styles/index.css`. For code structure, see [docs/ARCHITECTURE.md](ARCHITECTURE.md). For how the project works, see [docs/HOW-IT-WORKS.md](HOW-IT-WORKS.md).