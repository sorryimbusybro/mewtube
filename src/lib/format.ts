/** Formatting helpers that match YouTube's number and date wording. */

/** 596 -> "9:56", 3725 -> "1:02:05" */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const ss = String(s).padStart(2, '0')
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${ss}`
  return `${m}:${ss}`
}

/** 1234567 -> "1.2M", 987654 -> "987K", 1234 -> "1.2K" */
export function formatCompactNumber(value: number): string {
  const n = Math.max(0, Math.round(value))
  if (n < 1000) return String(n)
  if (n < 1_000_000) {
    const k = n / 1000
    return `${k >= 100 ? Math.round(k) : trimZero(k.toFixed(1))}K`
  }
  if (n < 1_000_000_000) {
    const m = n / 1_000_000
    return `${m >= 100 ? Math.round(m) : trimZero(m.toFixed(1))}M`
  }
  const b = n / 1_000_000_000
  return `${b >= 100 ? Math.round(b) : trimZero(b.toFixed(1))}B`
}

function trimZero(text: string): string {
  return text.endsWith('.0') ? text.slice(0, -2) : text
}

/** 1234567 -> "1.2M views", 1 -> "1 view" */
export function formatViews(value: number): string {
  const label = formatCompactNumber(value)
  return `${label} ${value === 1 ? 'view' : 'views'}`
}

/** 3725000 -> "3.72M subscribers" */
export function formatSubscriberCount(value: number): string {
  const label = formatCompactNumber(value)
  return `${label} ${value === 1 ? 'subscriber' : 'subscribers'}`
}

/** ISO date -> "3 days ago" / "2 weeks ago" / "1 year ago" */
export function timeAgo(isoDate: string, now: Date = new Date()): string {
  const then = new Date(isoDate).getTime()
  if (Number.isNaN(then)) return ''
  const diffSeconds = Math.max(0, Math.floor((now.getTime() - then) / 1000))
  if (diffSeconds < 60) return 'Just now'
  const minutes = Math.floor(diffSeconds / 60)
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} ${days === 1 ? 'day' : 'days'} ago`
  if (days < 30) {
    const weeks = Math.floor(days / 7)
    return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`
  }
  if (days < 365) {
    const months = Math.floor(days / 30)
    return `${months} ${months === 1 ? 'month' : 'months'} ago`
  }
  const years = Math.floor(days / 365)
  return `${years} ${years === 1 ? 'year' : 'years'} ago`
}

/** ISO date -> "Jan 5, 2026" */
export function formatFullDate(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
