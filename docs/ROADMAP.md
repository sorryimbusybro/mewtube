# Mewtube roadmap

Mewtube is built in small steps. Each step leaves the app working in demo mode and with Supabase, with `npm run build`, `npm run typecheck`, and `npm run lint` passing.

## What works now

- Project scaffold: React 19, Vite, TypeScript, Tailwind CSS v4, React Router, lucide-react, and Supabase JS.
- Design system: dark theme by default and a light theme, CSS variables and Tailwind tokens, Roboto-like font stack, Mewtube logo, favicon, and PWA manifest.
- App shell: 56px header, 240px sidebar with a 72px icon rail, mobile bottom navigation, slide-over drawer, category chips, and hover and focus states.
- Home feed: category and topic chips, responsive video grid, skeletons, empty and error states, card hover actions.
- Search: header search pill, results page with filter and sort chips.
- Watch page: custom HTML5 player, title, like and dislike, share, save, download message, channel row, description, comments, and Up next with autoplay.
- Channel pages: banner, avatar, tabs, and video grids for `/@handle` and `/channel/:id`.
- Upload: file or URL, metadata, thumbnail, visibility, demo storage, and Supabase bucket upload.
- History, library, playlists, subscriptions feed, You page, and notifications.
- Shorts: vertical player with scroll snap, swipe, arrows, keyboard, reactions, comments, mute, and share.
- Auth: sign in, sign up, demo sign in, Supabase email auth, forgot password, and reset password.
- Settings: profile edit, appearance, playback, notifications, Supabase status, and demo data reset.
- Data layer: one `AppRepository` interface with demo and Supabase implementations.
- Supabase SQL: schema, storage buckets, and seed data.
- Footer pages: about, press, copyright, contact, creators, advertise, developers, terms, privacy, policy, how it works, and test features.
- GitHub Pages deploy workflow with optional Supabase secrets.

## What may come next

- PWA service worker and offline shell.
- Avatar file upload to the avatars bucket.
- Profile bio editing.
- Captions and video quality.
- Better accessibility and performance.
- Pagination or infinite scroll for long lists.

## Out of scope

- Live streaming.
- Shorts creation.
- Monetization.
- Paid services.
- A custom backend server.