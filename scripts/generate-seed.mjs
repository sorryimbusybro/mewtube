// Generates supabase/seed.sql from the bundled demo data (src/data/demo.ts).
// Usage: node scripts/generate-seed.mjs
// It bundles src/data/demo.ts with esbuild, imports it, and writes idempotent SQL.
import { build } from 'esbuild'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const outDir = mkdtempSync(join(tmpdir(), 'mewtube-seed-'))
const outFile = join(outDir, 'demo.mjs')
await build({
  entryPoints: ['src/data/demo.ts'],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  outfile: outFile,
  logLevel: 'error',
})
const demo = await import(pathToFileURL(outFile).href)

const q = (value) => {
  if (value === null || value === undefined) return 'null'
  return `'${String(value).replace(/'/g, "''")}'`
}
const arr = (values) => `array[${values.map(q).join(', ')}]::text[]`
const daysAgoSql = (iso) => {
  const days = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 86400000))
  return `now() - interval '${days} days'`
}

const lines = []
lines.push('-- =============================================================================')
lines.push('-- Mewtube seed data (generated from src/data/demo.ts by scripts/generate-seed.mjs)')
lines.push('-- Run after schema.sql. Safe to run more than once (on conflict do nothing).')
lines.push('-- =============================================================================')
lines.push('')
lines.push('-- Categories')
lines.push('insert into public.categories (id, name, sort_order) values')
lines.push(
  demo.DEMO_CATEGORIES.map((c) => `  (${q(c.id)}, ${q(c.name)}, ${c.sort_order})`).join(',\n') +
    '\non conflict (id) do update set name = excluded.name, sort_order = excluded.sort_order;',
)
lines.push('')
lines.push('-- Channels')
lines.push(
  'insert into public.channels (id, owner_id, handle, name, avatar_url, banner_url, description, subscribers_count, is_verified, created_at) values',
)
lines.push(
  demo.DEMO_CHANNELS.map(
    (c) =>
      `  (${q(c.id)}, null, ${q(c.handle)}, ${q(c.name)}, ${q(c.avatar_url)}, ${q(c.banner_url)}, ${q(c.description)}, ${c.subscribers_count}, ${c.is_verified}, ${daysAgoSql(c.created_at)})`,
  ).join(',\n') + '\non conflict (id) do nothing;',
)
lines.push('')
lines.push('-- Videos')
lines.push(
  'insert into public.videos (id, channel_id, title, description, thumbnail_url, video_url, duration_seconds, category_id, tags, views_count, likes_count, dislikes_count, comments_count, published_at, created_at, visibility, is_short) values',
)
lines.push(
  demo.DEMO_VIDEOS.map(
    (v) =>
      `  (${q(v.id)}, ${q(v.channel_id)}, ${q(v.title)}, ${q(v.description)}, ${q(v.thumbnail_url)}, ${q(v.video_url)}, ${v.duration_seconds}, ${q(v.category_id)}, ${arr(v.tags)}, ${v.views_count}, ${v.likes_count}, ${v.dislikes_count}, ${v.comments_count}, ${daysAgoSql(v.published_at)}, ${daysAgoSql(v.published_at)}, ${q(v.visibility ?? 'public')}, ${v.is_short ? 'true' : 'false'})`,
  ).join(',\n') + '\non conflict (id) do nothing;',
)
lines.push('')
lines.push('-- Comments (seeded demo commenters are not auth users, so author_id stays null)')
lines.push('-- The counters above are already included in the seeded videos.comments_count.')
lines.push(
  'insert into public.comments (id, video_id, author_id, author_name, author_avatar_url, content, likes_count, parent_id, created_at) values',
)
lines.push(
  demo.DEMO_COMMENTS.map(
    (c) =>
      `  (${q(c.id)}, ${q(c.video_id)}, null, ${q(c.author_name)}, ${q(c.author_avatar_url)}, ${q(c.content)}, ${c.likes_count}, null, ${daysAgoSql(c.created_at)})`,
  ).join(',\n') + '\non conflict (id) do nothing;',
)
lines.push('')

writeFileSync('supabase/seed.sql', lines.join('\n'))
console.log(`Wrote supabase/seed.sql (${demo.DEMO_VIDEOS.length} videos, ${demo.DEMO_COMMENTS.length} comments)`)
