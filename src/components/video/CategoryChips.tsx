import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMediaQuery } from '@/hooks/useMediaQuery'

interface CategoryChipsProps {
  categories: { id: string; name: string }[]
  activeId: string
  onSelect: (categoryId: string) => void
  /** Stick under the header while scrolling (home page behavior). */
  sticky?: boolean
  loading?: boolean
}

/**
 * YouTube-style category bar: 56px tall with a bottom border on Home, 32px
 * chips that scroll sideways. Desktop shows gradient edge buttons with
 * chevrons; phones hide the bar while scrolling down and show it on scroll up.
 */
export function CategoryChips({
  categories,
  activeId,
  onSelect,
  sticky = false,
  loading = false,
}: CategoryChipsProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(false)
  const isPhone = useMediaQuery('(max-width: 639px)')
  const [phoneHidden, setPhoneHidden] = useState(false)

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    setCanLeft(el.scrollLeft > 4)
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    updateArrows()
    const el = scrollerRef.current
    if (!el) return
    el.addEventListener('scroll', updateArrows, { passive: true })
    const observer = new ResizeObserver(updateArrows)
    observer.observe(el)
    window.addEventListener('resize', updateArrows)
    return () => {
      el.removeEventListener('scroll', updateArrows)
      observer.disconnect()
      window.removeEventListener('resize', updateArrows)
    }
  }, [categories, loading, updateArrows])

  // On phones the chips slide up behind the header while scrolling down,
  // then come back on scroll up or near the top.
  useEffect(() => {
    if (!isPhone || !sticky) {
      setPhoneHidden(false)
      return
    }
    let lastY = window.scrollY
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      window.requestAnimationFrame(() => {
        const y = window.scrollY
        const delta = y - lastY
        if (y < 72) setPhoneHidden(false)
        else if (delta > 8) setPhoneHidden(true)
        else if (delta < -8) setPhoneHidden(false)
        lastY = y
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isPhone, sticky])

  const scrollByPage = (direction: -1 | 1) => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollBy({ left: direction * Math.max(240, el.clientWidth * 0.65), behavior: 'smooth' })
  }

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

  const edgeButtonClass =
    'text-text hover:bg-chip absolute top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full transition-opacity duration-150'

  return (
    <div
      data-testid="category-chips"
      className={`z-30 bg-bg transition-transform duration-200 ease-out ${
        sticky ? 'border-divider sticky top-14 -mx-4 border-b' : ''
      } ${phoneHidden ? '-translate-y-full' : 'translate-y-0'}`}
    >
      <div className="relative flex h-14 items-center">
        <div
          ref={scrollerRef}
          role="tablist"
          aria-label="Video categories"
          onKeyDown={handleKeyDown}
          className="no-scrollbar flex h-full items-center gap-3 overflow-x-auto px-4"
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

        {/* Desktop edge fade + chevron buttons */}
        <button
          type="button"
          aria-label="Scroll categories left"
          tabIndex={canLeft ? 0 : -1}
          aria-hidden={!canLeft}
          onClick={() => scrollByPage(-1)}
          className={`from-bg via-bg/95 absolute inset-y-0 left-0 hidden w-16 items-center justify-start bg-gradient-to-r pl-2 transition-opacity duration-150 sm:flex ${
            canLeft ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <span className={edgeButtonClass}>
            <ChevronLeft size={24} aria-hidden="true" />
          </span>
        </button>
        <button
          type="button"
          aria-label="Scroll categories right"
          tabIndex={canRight ? 0 : -1}
          aria-hidden={!canRight}
          onClick={() => scrollByPage(1)}
          className={`from-bg via-bg/95 absolute inset-y-0 right-0 hidden w-16 items-center justify-end bg-gradient-to-l pr-2 transition-opacity duration-150 sm:flex ${
            canRight ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <span className={edgeButtonClass}>
            <ChevronRight size={24} aria-hidden="true" />
          </span>
        </button>
      </div>
    </div>
  )
}
