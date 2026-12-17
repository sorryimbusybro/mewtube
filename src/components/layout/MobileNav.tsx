import { Link, useLocation } from 'react-router-dom'
import { Clapperboard, Home, PlaySquare, Plus, UserRound, type LucideIcon } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { Avatar } from '@/components/ui/Avatar'

interface MobileTab {
  id: string
  label: string
  to: string
  icon: LucideIcon
  active: boolean
  isCreate?: boolean
}

/** YouTube-style bottom navigation, shown below 768px. */
export function MobileNav() {
  const { pathname } = useLocation()
  const { user } = useAuth()

  const tabs: MobileTab[] = [
    { id: 'home', label: 'Home', to: '/', icon: Home, active: pathname === '/' },
    { id: 'shorts', label: 'Shorts', to: '/shorts', icon: Clapperboard, active: pathname.startsWith('/shorts') },
    { id: 'create', label: 'Create', to: '/upload', icon: Plus, active: pathname === '/upload', isCreate: true },
    {
      id: 'subscriptions',
      label: 'Subscriptions',
      to: '/feed/subscriptions',
      icon: PlaySquare,
      active: pathname === '/feed/subscriptions',
    },
    {
      id: 'you',
      label: 'You',
      to: '/feed/you',
      icon: UserRound,
      active:
        pathname.startsWith('/feed/you') ||
        pathname === '/you' ||
        pathname.startsWith('/library') ||
        pathname.startsWith('/settings'),
    },
  ]

  return (
    <nav
      aria-label="Mobile navigation"
      data-testid="mobile-nav"
      className="bg-bg border-divider fixed inset-x-0 bottom-0 z-50 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-14 grid-cols-5">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <li key={tab.id} className="min-w-0">
              <Link
                to={tab.to}
                aria-current={tab.active ? 'page' : undefined}
                data-testid={`mobile-nav-${tab.id}`}
                className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] leading-3 font-medium ${
                  tab.active ? 'text-text' : 'text-text-secondary'
                }`}
              >
                {tab.id === 'you' && user ? (
                  <Avatar src={user.avatar_url} name={user.display_name} size={24} />
                ) : tab.isCreate ? (
                  <span className="border-text text-text flex size-6 items-center justify-center rounded-full border-[1.5px]">
                    <Icon size={16} strokeWidth={2} aria-hidden="true" />
                  </span>
                ) : (
                  <Icon
                    size={24}
                    strokeWidth={tab.active ? 2 : 1.75}
                    aria-hidden="true"
                    className={tab.active ? 'fill-current' : ''}
                  />
                )}
                <span className="max-w-full truncate px-0.5">{tab.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
