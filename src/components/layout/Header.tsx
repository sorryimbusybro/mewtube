import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Menu, Mic, Moon, Plus, Search, Sun, X } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { IconButton } from '@/components/ui/IconButton'
import { useAuth } from '@/features/auth/auth-context'
import { useTheme } from '@/hooks/useTheme'
import { AuthMenu } from '@/features/auth/AuthMenu'
import { buildResultsPath } from '@/features/search'
import { repository } from '@/lib/data'
import { NOTIFICATIONS_CHANGED_EVENT } from '@/features/notifications/events'

/**
 * Sticky 56px top bar.
 *  - < md: hamburger, logo, search icon.
 *  - >= md: hamburger, logo, centered search pill with clear + search buttons, mic,
 *           Create, notifications, theme toggle, Sign in / avatar.
 */
export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const { user, isDemo } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const [unread, setUnread] = useState(0)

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

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const q = query.trim()
    if (!q) {
      inputRef.current?.focus()
      return
    }
    navigate(buildResultsPath(q))
    inputRef.current?.blur()
  }

  const clearQuery = () => {
    setQuery('')
    inputRef.current?.focus()
  }

  return (
    <header
      data-testid="header"
      className="bg-header sticky top-0 z-50 flex h-14 items-center gap-0.5 px-2 sm:px-4"
    >
      {/* Left: menu + logo */}
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        <IconButton label="Toggle sidebar" onClick={onMenuClick} data-testid="menu-button">
          <Menu size={24} />
        </IconButton>
        <Logo showModeBadge={isDemo} />
      </div>

      {/* Center: desktop search */}
      <form
        role="search"
        onSubmit={submit}
        className="hidden min-w-0 flex-1 justify-center px-4 md:flex"
      >
        <div className="flex w-full max-w-[600px] items-center">
          <div className="border-border bg-search focus-within:border-link relative flex h-10 min-w-0 flex-1 items-center rounded-l-full border pr-1 pl-4">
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
              className="text-text placeholder:text-text-secondary h-full w-full min-w-0 bg-transparent text-base outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={clearQuery}
                aria-label="Clear search"
                data-testid="search-clear-button"
                className="text-text hover:bg-hover inline-flex size-9 shrink-0 items-center justify-center rounded-full"
              >
                <X size={20} />
              </button>
            )}
          </div>
          <button
            type="submit"
            aria-label="Search"
            data-testid="search-button"
            className="border-border bg-chip hover:bg-chip-hover text-text flex h-10 w-16 shrink-0 items-center justify-center rounded-r-full border border-l-0"
          >
            <Search size={20} />
          </button>
          <button
            type="button"
            aria-label="Search with your voice"
            title="Search with your voice"
            onClick={() => navigate('/results')}
            className="bg-chip hover:bg-chip-hover text-text ml-4 hidden size-10 shrink-0 items-center justify-center rounded-full lg:inline-flex"
          >
            <Mic size={20} />
          </button>
        </div>
      </form>

      {/* Mobile spacer + search icon */}
      <div className="min-w-0 flex-1 md:hidden" />
      <IconButton
        label="Search"
        className="md:hidden"
        data-testid="mobile-search-button"
        onClick={() => navigate('/results')}
      >
        <Search size={22} />
      </IconButton>

      {/* Right: create, notifications, theme, account */}
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        <Link
          to="/upload"
          data-testid="create-button"
          className="bg-chip hover:bg-chip-hover text-text hidden h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium sm:inline-flex"
        >
          <Plus size={20} aria-hidden="true" />
          <span className="hidden lg:inline">Create</span>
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
    </header>
  )
}
