# Connecting Mewtube to your own Supabase project

Mewtube runs without any setup in demo mode. Follow these steps when you want real accounts, a real database and real file storage. Everything here is free on Supabase's free tier.

You need: a Supabase account and a local copy of Mewtube.

## 1. Create a Supabase project

1. Go to https://supabase.com/dashboard and sign in.
2. Click **New project**, pick an organization, a name (for example `mewtube`), a strong database password and a region close to you.
3. Wait until the project is ready (about 1-2 minutes).

## 2. Run the SQL files

Open **SQL Editor → New query** in the dashboard. Run the files in this order, one at a time, and check for "Success":

1. `supabase/schema.sql` — tables, indexes, triggers, Row Level Security policies and grants. Safe to run again.
2. `supabase/seed.sql` — demo categories, channels, videos and comments (same ids as demo mode). Safe to run again.
3. `supabase/storage.sql` — creates the `avatars`, `thumbnails` and `videos` buckets and their access policies. Safe to run again.

With the Supabase CLI you can also run them from the terminal, for example `supabase db execute --file supabase/schema.sql` or by pasting the files in the SQL Editor. After changing `src/data/demo.ts`, regenerate the seed with `npm run seed:generate`.

What gets created:

- Tables: `profiles`, `categories`, `channels`, `videos`, `comments`, `likes`, `comment_likes`, `subscriptions`, `playlists`, `playlist_items`, `watch_history`, `notifications`.
- A trigger on `auth.users` that creates a `profiles` row for every new user.
- Triggers that keep `likes_count`, `dislikes_count`, `comments_count` and `subscribers_count` in sync.
- RLS: public read for profiles, categories, channels, videos and comments; owner-only writes; private likes, subscriptions and watch history.
- Buckets: `avatars` (public, 2 MB, images), `thumbnails` (public, 5 MB, images), `videos` (public, 500 MB, MP4/WebM/MOV). Signed-in users can write only into `{their-user-id}/...`.

## 2b. Migrating from piece 1

If you already ran `schema.sql` before this version, run the updated `supabase/schema.sql` again. The new statements are additive:

- `videos.visibility` (`public` / `unlisted` / `private`, default `public`) and `videos.is_short` (default `false`), added with `alter table ... add column if not exists`.
- The `videos` select policy now hides `private` videos from other users; `unlisted` stays readable by link.
- New table `comment_likes` (owner-only RLS) with a trigger that updates `comments.likes_count`.
- New table `notifications` (owner-only read/update RLS) with triggers that notify subscribers on new public videos and comment authors on comment likes.
- Grants for `comment_likes` and `notifications`.

Then run `npm run seed:generate` and re-run `supabase/seed.sql` if you want the five demo Shorts (`is_short = true`) in Supabase. `supabase/storage.sql` does not change: uploads use the existing `videos` and `thumbnails` buckets under `{userId}/...`.

New in the schema since the first release:

- `videos.visibility`, `videos.is_short`
- `comment_likes` table
- `notifications` table
- Triggers `videos_notify_subscribers` (on `notify_new_video()`), `comment_likes_notify_author` (on `notify_comment_like()`), `comment_likes_apply_delta` (on `apply_comment_like_delta()`)

## 3. Get your API credentials

In the dashboard open **Project Settings → API** (or the **Connect** button at the top of the project):

- **Project URL** -> `VITE_SUPABASE_URL` (looks like `https://abcdefghijklm.supabase.co`).
- **anon / public** key -> `VITE_SUPABASE_ANON_KEY`.

Use the anon (publishable) key only. Never put the `service_role` key in a frontend `.env` file or in git. Row Level Security is what protects the data.

## 4. Create your `.env`

In the project root:

```bash
cp .env.example .env
```

Then edit `.env`:

```env
VITE_SUPABASE_URL=https://abcdefghijklm.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...your-anon-key...
```

`.env` is ignored by git. Restart `npm run dev` after changing it (Vite reads env vars at startup). The app switches to Supabase mode automatically when both values are present: the "demo" superscript disappears from the logo and the Sign in popover no longer shows "Demo mode".

Same variables for a production build: set them in your host's environment settings before running `npm run build`.

## 4b. GitHub Pages demo with your own Supabase

To use Supabase in the GitHub Pages build without committing keys:

1. Open the repository on GitHub, then **Settings → Secrets and variables → Actions**.
2. Add repository secrets named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Re-run the deploy workflow with a push to `main` or **Run workflow**.

Forks without these secrets keep building in demo mode. The anon key is public in the built frontend by design. Never add the `service_role` key.

## 5. Enable email auth

1. Open **Authentication → Providers** (or **Sign In / Providers**) and make sure **Email** is enabled.
2. For quick local testing, open **Authentication → Sign In / Providers → Email** and turn **Confirm email** off. New users are then signed in right after sign up.
   - If you keep **Confirm email** on, the app shows "Check your inbox to confirm your email, then sign in." after sign up. The link in the email returns the user to your app origin.
3. Password rules: the app asks for at least 6 characters. You can raise the minimum in **Authentication → Policies / Providers**.

## 6. Set redirect URLs

Open **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000` for local development (change it to your production URL later).
- **Redirect URLs:** add every origin you use:
  - `http://localhost:3000`
  - `http://localhost:3000/**`
  - `http://localhost:3000/mewtube/**`
  - `http://localhost:4173/**` (if you use `npm run preview`)
  - `https://sorryimbusybro.github.io/mewtube/**`
  - your production URL, for example `https://mewtube.example.com/**`

`signUp` and the password reset flow pass `emailRedirectTo: window.location.origin + import.meta.env.BASE_URL` (with `reset-password` for reset links), so links come back to the app origin and base path. Origins that are not listed are rejected by Supabase.

## 7. Try it

1. `npm run dev` and open http://localhost:3000.
2. The home feed now loads from your `videos` table (29 seeded videos).
3. Click **Sign in** (top right) to open `/signin`, click **Create account** to open `/signup`, enter a display name, email and password, and submit. Confirm your email if confirmation is enabled.
4. Check **Table Editor → profiles**: a row was created for the new user.
5. On a watch page, like the video, subscribe, save to Watch later and add a comment. Check the `likes`, `subscriptions`, `playlists`, `playlist_items`, `comments` and `watch_history` tables.
6. Refresh the page: the session is restored and your state is still there.

## 8. Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| App still shows "demo" next to the logo | `.env` is missing, has empty values, the URL does not start with `https://`, or the key is shorter than 21 characters. Restart the dev server. |
| "new row violates row-level security policy" on sign up | Run `supabase/schema.sql` again; the `handle_new_user` trigger must exist on `auth.users`. |
| Sign up works but you are not signed in | Email confirmation is on. Confirm through the email link, or turn confirmation off for local testing. |
| Confirmation link goes to the wrong page or shows an error | Add your origin to **Authentication → URL Configuration → Redirect URLs** and set the Site URL. |
| Home is empty after setup | `supabase/seed.sql` was not run, or RLS is blocking reads. Re-run the seed and check the "Videos are public" policy. |
| Like count resets or looks wrong | Re-run `schema.sql` to install the `apply_like_delta` trigger. Seeded counts are preserved; triggers apply deltas only. |
| Comment shows "Mewtube user" | The comment row has no `author_name`. New comments through the app always store the name snapshot. |
| Storage upload returns 403 | Run `storage.sql`, make sure you are signed in, and upload to `{your-user-id}/filename` inside the right bucket. |
| CORS or network errors in the console | Check that the URL in `.env` has no trailing slash and no spaces, and that the project is not paused (free projects pause after inactivity). |

## 9. Resetting

- Re-run `supabase/seed.sql` to restore the demo videos (it does not overwrite existing rows).
- To wipe everything, drop the tables and buckets in the SQL Editor and run the three files again.
- In demo mode, open **Settings → Demo data → Reset demo data**, run `clearDemoState()` from `@/lib/data` in the browser console, or just clear site data.

## 10. Security notes

- Only the anon key belongs in this app. RLS policies restrict what anonymous and signed-in users can read and write.
- `categories` has no write policy: change it from the SQL Editor or the dashboard.
- Seeded channels have `owner_id = null`, so no user can edit or delete them or upload videos to them. Piece 3 creates a channel owned by the signed-in user for uploads.
- The `storage.objects` policies allow writes only inside `{auth.uid()}/...`. Keep that path convention in every upload feature.
