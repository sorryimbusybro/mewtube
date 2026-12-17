/** Build a full public app URL that keeps the Vite base path (for example `/mewtube/`). */
export function appUrl(path: string): string {
  if (typeof window === 'undefined') return path
  const base = import.meta.env.BASE_URL || '/'
  const cleanPath = path.replace(/^\//, '')
  return new URL(`${base.replace(/\/?$/, '/')}${cleanPath}`, window.location.origin).toString()
}
