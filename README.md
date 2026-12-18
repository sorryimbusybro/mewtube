# Mewtube

Mewtube is a video site that looks and works like YouTube. It has a home feed, search, a watch page, comments, Shorts, channels, playlists, history, uploads, sign in, and settings.

Live site: https://sorryimbusybro.github.io/mewtube/

![Mewtube home page](docs/screenshots/home-desktop-dark.png)

Built by Manish. © 2026 Mewtube.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. No setup is needed. Mewtube runs in demo mode with bundled data.

Other commands:

```bash
npm run typecheck
npm run lint
npm run build
npm run preview
```

Node 20.19 or newer is required.

## Demo mode

Demo mode is automatic when Supabase is not set up. A small "demo" mark shows next to the logo.

- The catalog has 29 videos, 5 Shorts, 10 channels, and 14 categories.
- Click "Demo sign in" on the sign in page to sign in as Demo Viewer.
- Your likes, playlists, history, and uploads are saved in your browser.
- To reset, open Settings and use "Reset demo data".

## Connect your own Supabase

1. Create a project at supabase.com.
2. Run `supabase/schema.sql`, then `supabase/seed.sql`, then `supabase/storage.sql` in the SQL Editor.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Restart `npm run dev`.

Full steps are in [docs/SUPABASE.md](docs/SUPABASE.md).

For GitHub Pages, add the two values as repository secrets named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The live site then uses your Supabase project.

## Screenshots

| View | File |
| --- | --- |
| Home (desktop, dark) | ![Home desktop](docs/screenshots/home-desktop-dark.png) |
| Watch page (desktop) | ![Watch desktop](docs/screenshots/watch-desktop.png) |
| Shorts (phone) | ![Shorts phone](docs/screenshots/shorts-mobile.png) |
| Home (phone, dark) | ![Home phone](docs/screenshots/home-mobile-dark.png) |

## Docs

- [How it works](docs/HOW-IT-WORKS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN.md)
- [Roadmap](docs/ROADMAP.md)
- [Supabase setup](docs/SUPABASE.md)
- [Contributing](CONTRIBUTING.md)

## License

Open source. Anyone can read, use and share the code. The demo videos belong to their own owners.