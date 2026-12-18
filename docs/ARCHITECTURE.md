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
                  ├─ /forgot-password, /reset-password  ForgotPasswordPage, ResetPasswordPage
                  ├─ /settings         SettingsPage
                  ├─ /channel/:channelId, /@handle  ChannelPage
                  ├─ /history, /library, /playlists, /you, /notifications  dedicated pages
                  ├─ /playlist, /playlist/:playlistId  PlaylistDetailPage
                  ├─ /feed/:section    FeedPage
                  ├─ /coming-soon      ComingSoonPage
                  ├─ /reports, /help   ComingSoonPage presets
                  ├─ footer pages      InfoPage (/about, /press, /copyright, /contact, /creators, /advertise, /developers, /terms, /privacy, /policy, /how-it-works, /test-features)
                  └─ *                 NotFoundPage
```

## 2. Routing map

The main routes are listed in the overview above. `ScrollToTop` scrolls to the top when the pathname or query changes. The mobile drawer closes on navigation.

A static host must rewrite unknown paths to `/index.html` (SPA fallback). `vite dev` and `vite preview` already do this.

## 3. Data flow

```
Page / feature hook
   └─ repository (src/lib/data/index.ts)        <-- the only entry point
        ├─ DemoRepository      (mode = 'demo')
        └─ SupabaseRepository  (mode = 'supabase')
```

Key files:

| File | Role |
| --- | --- |
| `src/lib/config.ts` | Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. `isSupabaseConfigured()` requires an `https://` URL and a key longer than 20 characters. |
| `src/lib/supabase/client.ts` | Creates the single Supabase client. `supabase` is `null` in demo mode. |
| `src/lib/data/repository.ts` | The `AppRepository` interface (the contract). |
| `src/lib/data/demoRepository.ts` | Demo implementation. Uses bundled data and localStorage. |
| `src/lib/data/supabaseRepository.ts` | Supabase implementation using PostgREST. |
| `src/lib/data/localStore.ts` | `readStore`, `writeStore`, `removeStore`, `clearDemoState`; prefixes keys with `mewtube:`. |
| `src/lib/data/index.ts` | Picks the implementation once based on mode. |

The repository methods cover catalog, comments, reactions, subscriptions, library, playlists, notifications, and upload. See `src/lib/data/repository.ts` for the full list.

Demo mode keeps user state in localStorage under the `mewtube:` prefix. Supabase mode uses the database tables and storage buckets described in `docs/SUPABASE.md`.

## 4. State management

No global state library. State lives where it is used:

- Auth session: `AuthProvider`
- Theme: `useTheme()` and localStorage
- Sidebar collapsed: `AppShell` and localStorage
- Queue, hidden videos, UI prefs: localStorage
- Data lists: feature hooks like `useVideos`
- Player state: `VideoPlayer`

All data effects use a `cancelled` flag in their cleanup to ignore late responses.

## 5. Auth model

`AuthContextValue` has `user`, `initializing`, `mode`, `isDemo`, `signIn`, `signUp`, `signInDemo`, `signOut`, `updateProfile`, and `resendConfirmation`.

- **Demo mode:** sessions live in localStorage. Any email works. No email is sent.
- **Supabase mode:** uses Supabase Auth. `getSession()` restores the session on load. `signUp` passes `display_name` in user metadata and an email redirect URL.
- `updateProfile` updates the stored user in demo mode, or `auth.updateUser` and the `profiles` row in Supabase mode.

Signed-in-only actions show a toast when signed out.

## 6. Database schema overview

Full definitions are in `supabase/schema.sql`. Main tables:

- `profiles`, `categories`, `channels`, `videos`, `comments`
- `likes`, `comment_likes`, `subscriptions`
- `playlists`, `playlist_items`, `watch_history`, `notifications`

Triggers keep counters in sync and create profiles and notifications. Row Level Security controls access. Storage buckets are `avatars`, `thumbnails`, and `videos`.

## 7. Demo seed data

`src/data/demo.ts` is the source of truth for demo mode. It has categories, channels, videos, Shorts, comments, and notifications. `scripts/generate-seed.mjs` builds `supabase/seed.sql` from it. Run `npm run seed:generate` after changing demo data.

## 8. Build and tooling

- Vite config: React and Tailwind v4 plugins, `@` alias, `base` from `VITE_BASE`, dev server on port 3000, preview on 4173, manual chunks for react and supabase.
- `App.tsx` passes `basename={import.meta.env.BASE_URL}` to `BrowserRouter`.
- Share links use `src/lib/url.ts` so they keep the base path.
- GitHub Pages workflow runs typecheck, builds with `/mewtube/`, copies `index.html` to `404.html`, and deploys on push to `main`.
- TypeScript uses strict mode with `verbatimModuleSyntax` and `erasableSyntaxOnly`.

## 9. Still open

- PWA service worker and offline shell.
- Avatar file upload and bio editing.
- Captions and video quality are placeholders.
- Download is not implemented.

See [docs/ROADMAP.md](ROADMAP.md) for more detail.<|end|><|start|>write_file to=assistant<|channel|>analysis<|message|>{"file":"docs/ARCHITECTURE.md","message":"String replace applied successfully."}