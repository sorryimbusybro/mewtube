# How Mewtube is made

This page explains what Mewtube is built with, how the parts fit together, and how it gets online. It is written in simple English.

## 1. What Mewtube is

Mewtube is a video website that looks and works like YouTube. It has a home feed, search, a watch page, comments, Shorts, channels, playlists, history, liked videos, upload, sign in, and settings.

It is an open-source project built by Manish. It is not connected to YouTube or Google.

Live site: https://sorryimbusybro.github.io/mewtube/
Code: https://github.com/sorryimbusybro/mewtube

© 2026 Mewtube. Built by Manish.

## 2. What it is made with

Mewtube is a website that runs in your browser. There is no server of our own. These are the tools used to build it:

| Tool | What it does, in simple words |
| --- | --- |
| TypeScript | The main language. It is JavaScript with type checks, so many mistakes are caught before the site runs. |
| React 19 | Builds the screen from small reusable parts called components. When data changes, React updates only the part that changed. |
| Vite 7 | The build tool. It starts the local test server and packs all files into a small set for the internet. |
| Tailwind CSS v4 | A styling tool. Colors, spacing, rounded corners, and sizes are written as small class names on each element. |
| React Router 7 | Changes the page without reloading the browser. Each URL like `/watch?v=1` shows a different page. |
| lucide-react | The icon set (search, bell, thumbs up, and so on). |
| Supabase JS | Talks to Supabase, which gives real accounts, a database, and file storage when you connect it. |
| HTML5 video | The watch page and Shorts use the browser's own video player, wrapped in our own controls. |

No other framework, no server code, no ads or tracking scripts.

## 3. How the app is put together

The app starts in `src/main.tsx` and loads `src/App.tsx`. `App.tsx` sets up the shared parts and the list of pages.

```
App
├─ AuthProvider      keeps track of who is signed in
├─ ToastProvider     shows the small popup message at the bottom
├─ BrowserRouter     picks the page from the URL
└─ AppShell          header, sidebar, mobile bottom bar
   └─ the page       Home, Watch, Shorts, Channel, and so on
```

The main folders inside `src`:

- `pages/` holds one file for each page, like `HomePage.tsx`, `WatchPage.tsx`, `ShortsPage.tsx`.
- `components/` holds shared pieces: layout, buttons, dialogs, video cards, the video player.
- `features/` holds logic for one job, like auth, comments, history, playlists, queue, upload.
- `lib/data/` holds the data layer (see section 5).
- `data/demo.ts` holds the demo videos, channels, categories, and comments.
- `types/` holds the shape of the data, like what a Video or a Channel looks like.

## 4. What you can do in it

Each line below is a page in the app.

- **Home** `/` shows a grid of videos with topic chips at the top. Chips filter the grid.
- **Search** `/results?search_query=...` shows video, Shorts, channel, and playlist results, with filter and sort chips.
- **Watch** `/watch?v=ID` has the player, like and share buttons, the description, comments, and an "Up next" list.
- **Shorts** `/shorts/:id` plays vertical clips. You can swipe on a phone or use arrow keys and buttons on a computer.
- **Channel** `/@handle` or `/channel/:id` shows the banner, avatar, tabs, and videos of a channel.
- **Upload** `/upload` adds a video from a file or a link, with a title, thumbnail, category, and visibility.
- **History and Library** `/history`, `/library`, `/playlists`, `/playlist/:id` keep what you watched, liked, saved for later, and your own playlists.
- **You** `/you` and **Notifications** `/notifications` show your things and your alerts.
- **Sign in and sign up** `/signin`, `/signup`, with **forgot password** `/forgot-password` and **reset password** `/reset-password`.
- **Settings** `/settings` changes your name and avatar, theme, playback, and more.
- **Footer pages** like `/about`, `/contact`, `/terms`, `/privacy`, `/developers`, and `/how-it-works` explain the project.

## 5. How the data works

All pages talk to one data layer in `src/lib/data/`. It has one interface and two versions behind it. The app picks one when it starts.

**Demo mode (the default).** No setup is needed. The demo videos, channels, and comments come from `src/data/demo.ts`. Things you do, like your history, likes, playlists, and sign in, are saved in your browser's local storage. They stay on that one device and one browser.

**Supabase mode.** If you add your own Supabase address and key, the app stores everything in your own Supabase project instead. That gives real accounts, a shared database, and file storage for uploads.

Mewtube chooses the mode from two settings: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. If they are missing, it runs in demo mode and shows a small "demo" mark next to the logo.

### Inside Supabase

The SQL files in `supabase/` create the database:

- `schema.sql` makes the tables: `profiles`, `categories`, `channels`, `videos`, `comments`, `likes`, `comment_likes`, `notifications`, `subscriptions`, `playlists`, `playlist_items`, and `watch_history`.
- `seed.sql` adds the demo videos, channels, and comments.
- `storage.sql` makes three storage buckets: `avatars`, `thumbnails`, and `videos`.

Supabase also has Row Level Security. It is a rule in the database that decides which rows each user may read and change. For example, a user can change only their own likes and playlists.

## 6. Accounts and passwords

In Supabase mode, email sign up and sign in use Supabase Auth. Supabase can send the confirmation email and the password reset email. The app opens `/forgot-password` and `/reset-password` pages for this.

In demo mode there are no real accounts. The "Demo sign in" button signs you in as a local demo user. Any email and password also work, and nothing is sent by email.

## 7. How it gets online

The code lives on GitHub. GitHub Pages hosts the site. A GitHub Actions workflow in `.github/workflows/deploy.yml` runs on each push to `main`:

1. It installs the packages.
2. It builds the site.
3. It publishes the finished files to GitHub Pages.

The GitHub repo does not contain any Supabase keys. The workflow reads them from GitHub's own secret settings, called repository secrets. This keeps the repo safe to share, and lets anyone use their own Supabase project. Only the public "anon" key goes there. The private "service_role" key must never be added.

## 8. How to run it yourself

You need Node.js version 20.19 or newer.

```
npm install
npm run dev
```

Then open http://localhost:3000 in your browser. It starts in demo mode with no setup.

Other commands:

```
npm run typecheck   # checks the TypeScript code
npm run lint        # checks the code for common problems
npm run build       # makes the files for the internet in dist/
npm run preview     # serves the built files
```

## 9. Where to read more

The repo has more docs in `docs/`:

- [docs/ARCHITECTURE.md](ARCHITECTURE.md) explains the code structure in detail.
- [docs/DESIGN.md](DESIGN.md) explains the colors, sizes, and spacing.
- [docs/SUPABASE.md](SUPABASE.md) gives the step by step Supabase setup.
- [docs/ROADMAP.md](ROADMAP.md) lists what is done and what may come next.
- [README.md](../README.md) gives the short overview.
- [CONTRIBUTING.md](../CONTRIBUTING.md) has contribution rules.

## 10. What Mewtube does not do yet

- In demo mode, an uploaded video file plays only in the tab where you uploaded it. After a reload you need to upload it again, or use a video link.
- Downloads show a short message, because Mewtube does not offer file downloads.
- Captions and video quality are placeholders.
- Replies to comments go one level deep only.
- There is no ad system, no money system, and no automatic content review.
- Mewtube cannot play any YouTube video. It plays its own demo clips and videos you add.