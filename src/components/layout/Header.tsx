import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Bell, Menu, Mic, Moon, Plus, Search, Sun, X } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { IconButton } from '@/components/ui/IconButton'
import { useAuth } from '@/features/auth/auth-context'
import { useTheme } from '@/hooks/useTheme'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useToast } from '@/features/toast/toast-context'
import { AuthMenu } from '@/features/auth/AuthMenu'
import { buildResultsPath } from '@/features/search'
import { repository } from '@/lib/data'
import { NOTIFICATIONS_CHANGED_EVENT } from '@/features/notifications/events'

const searchFieldClass =
  'border-search-border bg-search focus-within:border-link relative flex h-10 min-w-0 flex-1 items-center rounded-l-full border pr-1 pl-4'
const searchInputClass =
  'text-text placeholder:text-text-secondary h-full w-full min-w-0 bg-transparent text-base outline-none [&::-webkit-search-cancel-button]:hidden'
const searchSubmitClass =
  'border-search-border bg-search-button hover:bg-search-button-hover text-text flex h-10 w-16 shrink-0 items-center justify-center rounded-r-full border border-l-0 transition-colors'

/**
 * Sticky 56px top bar, same on every page.
 *  - < sm: hamburger, compact logo, search icon, theme, account. Search opens a full-width row.
 *  - >= sm: hamburger, logo, search pill with clear + attached submit button, Create, bell, theme, account.
 *  - >= lg: Create label and mic button.
 */
export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const { user, isDemo } = useAuth()
  const { showToast } = useToast()
  const isPhone = useMediaQuery('(max-width: 639px)')
  const inputRef = useRef<HTMLInputElement>(null)
  const mobileInputRef = useRef<HTMLInputElement>(null)
  const [unread, setUnread] = useState(0)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  const refreshUnread = useCallback(async () => {
    if (!user) {
      setUnread(0)
      return
    }
    try {
      const list = await repository.listNotifications(user.id)
      setUnread(list.filter((item) => !item.read).length)
    } catch {
      setUnread(0)
    }
  }, [user])

  useEffect(() => {
    void refreshUnread()
    const onChange = () => void refreshUnread()
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange)
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange)
  }, [refreshUnread, location.pathname])

  const urlQuery =
    location.pathname === '/results' ? (new URLSearchParams(location.search).get('search_query') ?? '') : ''
  const [query, setQuery] = useState(urlQuery)

  useEffect(() => {
    setQuery(urlQuery)
  }, [urlQuery])

  // Close the mobile search row on navigation and when the viewport grows.
  useEffect(() => {
    setMobileSearchOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!isPhone) setMobileSearchOpen(false)
  }, [isPhone])

  useEffect(() => {
    if (!mobileSearchOpen) return
    const timer = window.setTimeout(() => {
      mobileInputRef.current?.focus()
      mobileInputRef.current?.select()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [mobileSearchOpen])

  const runSearch = () => {
    const q = query.trim()
    if (!q) {
      if (mobileSearchOpen) mobileInputRef.current?.focus()
      else inputRef.current?.focus()
      return
    }
    navigate(buildResultsPath(q))
    setMobileSearchOpen(false)
    inputRef.current?.blur()
    mobileInputRef.current?.blur()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    runSearch()
  }

  const clearQuery = () => {
    setQuery('')
    if (mobileSearchOpen) mobileInputRef.current?.focus()
    else inputRef.current?.focus()
  }

  const closeMobileSearch = () => {
    setMobileSearchOpen(false)
    setQuery(urlQuery)
  }

  return (
    <header
      data-testid="header"
      className="bg-bg sticky top-0 z-50 flex h-14 items-center gap-0.5 px-2 sm:px-4"
    >
      {mobileSearchOpen ? (
        <div className="flex w-full min-w-0 items-center gap-1 sm:hidden">
          <IconButton label="Close search" onClick={closeMobileSearch} data-testid="mobile-search-close">
            <ArrowLeft size={24} />
          </IconButton>
          <form role="search" onSubmit={submit} className="flex min-w-0 flex-1 items-center">
            <div className={searchFieldClass}>
              <input
                ref={mobileInputRef}
                type="search"
                name="search_query"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search"
                aria-label="Search"
                autoComplete="off"
                data-testid="mobile-search-input"
                className={searchInputClass}
              />
              {query && (
                <button
                  type="button"
                  onClick={clearQuery}
                  aria-label="Clear search"
                  className="text-text hover:bg-hover inline-flex size-8 shrink-0 items-center justify-center rounded-full"
                >
                  <X size={20} />
                </button>
              )}
            </div>
            <button type="submit" aria-label="Search" className={`${searchSubmitClass} w-14`}>
              <Search size={20} />
            </button>
          </form>
        </div>
      ) : (
        <>
          {/* Left: menu + logo */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1 lg:w-[240px]">
            <IconButton label="Toggle sidebar" onClick={onMenuClick} data-testid="menu-button">
              <Menu size={24} />
            </IconButton>
            <Logo showModeBadge={isDemo} />
          </div>

          {/* Center: search pill + mic (sm and up) */}
          <form
            role="search"
            onSubmit={submit}
            className="hidden min-w-0 flex-1 justify-center px-2 sm:flex sm:px-4 xl:absolute xl:top-2 xl:left-1/2 xl:h-10 xl:w-[600px] xl:-translate-x-1/2 xl:px-0"
          >
            <div className="relative flex w-full items-center">
              <div className={searchFieldClass}>
                <input
                  ref={inputRef}
                  type="search"
                  name="search_query"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search"
                  aria-label="Search"
                  autoComplete="off"
                  data-testid="search-input"
                  className={searchInputClass}
                />
                {query && (
                  <button
                    type="button"
                    onClick={clearQuery}
                    aria-label="Clear search"
                    data-testid="search-clear-button"
                    className="text-text hover:bg-hover inline-flex size-8 shrink-0 items-center justify-center rounded-full"
                  >
                    <X size={20} />
                  </button>
                )}
              </div>
              <button type="submit" aria-label="Search" data-testid="search-button" className={searchSubmitClass}>
                <Search size={20} />
              </button>
              <button
                type="button"
                aria-label="Search with your voice"
                title="Search with your voice"
                onClick={() => showToast('Voice search is not available yet.')}
                className="bg-chip hover:bg-chip-hover text-text ml-4 hidden size-10 shrink-0 items-center justify-center rounded-full transition-colors min-[1360px]:inline-flex xl:absolute xl:top-0 xl:left-full"
              >
                <Mic size={20} />
              </button>
            </div>
          </form>

          {/* Phone: search icon */}
          <div className="min-w-0 flex-1 sm:hidden" />
          <IconButton
            label="Search"
            className="sm:hidden"
            data-testid="mobile-search-button"
            onClick={() => setMobileSearchOpen(true)}
          >
            <Search size={24} />
          </IconButton>

          {/* Right: create, notifications, theme, account */}
          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
            <Link
              to="/upload"
              aria-label="Create"
              title="Create"
              data-testid="create-button"
              className="bg-chip hover:bg-chip-hover text-text hidden size-10 items-center justify-center rounded-full transition-colors sm:inline-flex lg:h-9 lg:w-auto lg:gap-1.5 lg:px-4"
            >
              <Plus size={24} aria-hidden="true" />
              <span className="hidden text-sm font-medium lg:inline">Create</span>
            </Link>
            <span className="hidden sm:block">
              <IconButton
                label={unread > 0 ? `Notifications (${unread} unread)` : 'Notifications'}
                data-testid="notifications-button"
                onClick={() => navigate('/notifications')}
              >
                <Bell size={24} />
                {unread > 0 && (
                  <span
                    aria-hidden="true"
                    data-testid="notifications-badge"
                    className="bg-accent absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none font-medium text-white"
                  >
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </IconButton>
            </span>
            <IconButton
              label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={toggleTheme}
              data-testid="theme-toggle"
            >
              {theme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}
            </IconButton>
            <AuthMenu />
          </div>
        </>
      )}
    </header>
  )
}
