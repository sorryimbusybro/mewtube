/** Loading placeholder that mirrors the VideoCard layout, so there is no layout shift. */
export function VideoCardSkeleton() {
  return (
    <div data-testid="video-card-skeleton" aria-hidden="true" className="min-w-0">
      <div className="skeleton aspect-video w-full rounded-xl" />
      <div className="mt-3 flex items-start gap-3">
        <div className="skeleton size-9 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="skeleton h-4 w-[94%] rounded" />
          <div className="skeleton h-4 w-[62%] rounded" />
          <div className="skeleton h-3.5 w-[45%] rounded" />
          <div className="skeleton h-3.5 w-[35%] rounded" />
        </div>
      </div>
    </div>
  )
}
