import { readStore, writeStore } from '@/lib/data/localStore'

/** Player queue: list of video ids, next video first. Stored in this browser. */
const QUEUE_KEY = 'ui:queue'
/** Videos the user marked "Not interested". Hidden from grids in this browser. */
const HIDDEN_KEY = 'ui:hidden'
/** Channels the user marked "Don't recommend channel". Hidden from grids in this browser. */
const HIDDEN_CHANNELS_KEY = 'ui:hidden-channels'

export function getQueue(): string[] {
  return readStore<string[]>(QUEUE_KEY, [])
}

function notifyQueueChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('mewtube:queue-changed'))
}

/** Adds a video to the end of the queue. Returns false when it is already queued. */
export function addToQueue(videoId: string): boolean {
  const queue = getQueue()
  if (queue.includes(videoId)) return false
  writeStore(QUEUE_KEY, [...queue, videoId])
  notifyQueueChanged()
  return true
}

export function removeFromQueue(videoId: string): void {
  writeStore(
    QUEUE_KEY,
    getQueue().filter((id) => id !== videoId),
  )
  notifyQueueChanged()
}

export function clearQueue(): void {
  writeStore(QUEUE_KEY, [])
  notifyQueueChanged()
}

export function getHiddenVideoIds(): string[] {
  return readStore<string[]>(HIDDEN_KEY, [])
}

export function hideVideo(videoId: string): void {
  const hidden = getHiddenVideoIds()
  if (!hidden.includes(videoId)) writeStore(HIDDEN_KEY, [...hidden, videoId])
}

export function getHiddenChannelIds(): string[] {
  return readStore<string[]>(HIDDEN_CHANNELS_KEY, [])
}

export function hideChannel(channelId: string): void {
  const hidden = getHiddenChannelIds()
  if (!hidden.includes(channelId)) writeStore(HIDDEN_CHANNELS_KEY, [...hidden, channelId])
}

/** Small helper for the JSON-encoded `includeAll` flag used by owner-only video lists. */
export function ownerVideoQuery(channelId: string, includeShorts = false): {
  channelId: string
  includeAll: boolean
  includeShorts: boolean
  limit: number
} {
  return { channelId, includeAll: true, includeShorts, limit: 100 }
}
