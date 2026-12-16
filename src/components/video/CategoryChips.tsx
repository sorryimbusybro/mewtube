import { useRef, type KeyboardEvent } from 'react'
import type { Category } from '@/types'

interface CategoryChipsProps {
  categories: Category[]
  activeId: string
  onSelect: (categoryId: string) => void
  /** Stick under the header while scrolling (home page behavior). */
  sticky?: boolean
  loading?: boolean
}

/** Banner-like horizontal row of 32px category chips. Scrolls sideways on small screens. */
export function CategoryChips({
  categories,
  activeId,
  onSelect,
  sticky = false,
  loading = false,
}: CategoryChipsProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const buttons = Array.from(
      scrollerRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [],
    )
    const index = buttons.findIndex((button) => button === document.activeElement)
    if (index < 0) return
    const next = event.key === 'ArrowRight' ? index + 1 : index - 1
    const target = buttons[(next + buttons.length) % buttons.length]
    target?.focus()
    target?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }

  return (
    <div
      data-testid="category-chips"
      className={`no-scrollbar z-30 flex gap-3 overflow-x-auto bg-bg py-3 ${
        sticky ? 'sticky top-14 -mx-3 px-3 sm:-mx-4 sm:px-4 lg:-mx-6 lg:px-6' : ''
      }`}
    >
      <div
        ref={scrollerRef}
        role="tablist"
        aria-label="Video categories"
        onKeyDown={handleKeyDown}
        className="flex gap-3"
      >
        {loading && categories.length === 0
          ? Array.from({ length: 10 }, (_, index) => (
              <span key={index} className="skeleton h-8 w-20 shrink-0 rounded-lg" />
            ))
          : categories.map((category) => {
              const active = category.id === activeId
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  data-testid={`category-chip-${category.id}`}
                  onClick={() => onSelect(category.id)}
                  className={`h-8 shrink-0 rounded-lg px-3 text-sm leading-8 font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-chip-active text-chip-active-text'
                      : 'bg-chip text-text hover:bg-chip-hover'
                  }`}
                >
                  {category.name}
                </button>
              )
            })}
      </div>
    </div>
  )
}
