# Contributing to Mewtube

Mewtube is a small project by Manish. Help is welcome.

## Before you start

- Install Node.js 20.19 or newer.
- Run `npm install`.
- Run `npm run dev` and open http://localhost:3000.

## Rules

- The app must run in demo mode with no environment variables.
- Do not add a backend of your own or any paid service.
- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` may be used, and only the anon key.
- Do not commit any Supabase keys.
- Keep the product name as Mewtube everywhere.
- Use the design tokens in `src/styles/index.css`. Do not use raw color values.
- Every page must work in both dark and light themes.
- No horizontal scrolling at 360px width.
- Every page must work when signed out.

## Checks

Run these before you send a change:

```bash
npm run typecheck
npm run lint
npm run build
```

## Where things go

- Pages: `src/pages/`
- Shared UI: `src/components/ui/`
- Layout: `src/components/layout/`
- Video parts: `src/components/video/`
- Feature logic: `src/features/`
- Data layer: `src/lib/data/`
- Docs: `docs/`

## Docs

When you change routes or data flow, update `docs/ARCHITECTURE.md`.
When you change tokens or sizes, update `docs/DESIGN.md`.
When you change Supabase setup, update `docs/SUPABASE.md`.
Read `docs/HOW-IT-WORKS.md` for a plain overview.