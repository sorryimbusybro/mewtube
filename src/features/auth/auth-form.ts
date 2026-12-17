/** Shared non-component helpers for the auth and settings forms. */

export const authInputClass =
  'h-12 w-full rounded-lg border border-border bg-search px-3.5 text-[15px] text-text placeholder:text-text-secondary outline-none transition-colors focus:border-link focus:ring-1 focus:ring-link'

/** Accept only in-app relative paths for the post-auth redirect. */
export function safeNextPath(value: string | null): string {
  if (!value) return '/'
  if (!value.startsWith('/') || value.startsWith('//')) return '/'
  if (value.startsWith('/signin') || value.startsWith('/signup')) return '/'
  return value
}
