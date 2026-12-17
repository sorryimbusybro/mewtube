import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  ChevronUp,
  CircleUserRound,
  type LucideIcon,
} from 'lucide-react'
import type { Channel } from '@/types'
import { repository } from '@/lib/data'
import { useAuth } from '@/features/auth/auth-context'
import { Avatar } from '@/components/ui/Avatar'
import {
  EXPLORE_NAV,
  PRIMARY_NAV,
  SECONDARY_NAV,
  YOU_NAV,
  isNavItemActive,
  type NavItem,
} from './navItems'

interface SidebarProps {
  /** Icon-only 72px rail on desktop. */
  collapsed?: boolean
  /** Stay fixed under the top bar while the page scrolls. */
  sticky?: boolean
  /** Inside the mobile drawer: no fixed height or own scroll container. */
  inDrawer?: boolean
  /** Called after a link is clicked (used to close the mobile drawer). */
  onNavigate?: () => void
}

const FOOTER_GROUPS: { label: string; feature: string }[][] = [
  [
    { label: 'About', feature: 'about' },
    { label: 'Press', feature: 'press' },
    { label: 'Copyright', feature: 'copyright' },
    { label: 'Contact us', feature: 'contact' },
    { label: 'Creators', feature: 'creators' },
    { label: 'Advertise', feature: 'advertise' },
    { label: 'Developers', feature: 'developers' },
  ],
  [
    { label: 'Terms', feature: 'terms' },
    { label: 'Privacy', feature: 'privacy' },
    { label: 'Policy & Safety', feature: 'policy' },
    { label: 'How Mewtube works', feature: 'how-it-works' },
    { label: 'Test new features', feature: 'test-features' },
  ],
]

function itemClass(active: boolean) {
  return active ? 'bg-hover text-text' : 'text-text hover:bg-hover active:bg-active'
}

function IconButtonRow({
  item,
  active,
  onNavigate,
}: {
  item: NavItem
  active: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      data-testid={`nav-${item.id}`}
      className={`mx-3 flex h-10 items-center gap-6 rounded-[10px] px-3 text-sm font-medium transition-colors ${itemClass(active)}`}
    >
      <Icon
        size={24}
        strokeWidth={active ? 2.25 : 1.75}
        aria-hidden="true"
        className={`shrink-0 ${active && item.filledIcon ? 'fill-current' : ''}`}
      />
      <span className="truncate">{item.label}</span>
    </Link>
  )
}

function RailRow({
  to,
  label,
  icon: Icon,
  active = false,
  filledIcon = false,
  testId,
  onNavigate,
  tone = 'default',
}: {
  to: string
  label: string
  icon: LucideIcon
  active?: boolean
  filledIcon?: boolean
  testId: string
  onNavigate?: () => void
  tone?: 'default' | 'link'
}) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      data-testid={testId}
      title={label}
      className={`mx-1 flex flex-col items-center gap-1.5 rounded-[10px] px-1 py-4 text-center text-[10px] leading-3 font-medium transition-colors ${
        tone === 'link' ? 'text-link hover:bg-hover' : itemClass(active)
      }`}
    >
      <Icon
        size={24}
        strokeWidth={active ? 2.25 : 1.75}
        aria-hidden="true"
        className={active && filledIcon ? 'fill-current' : ''}
      />
      <span className="w-full truncate">{label}</span>
    </Link>
  )
}

function RailItem({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  return (
    <RailRow
      to={item.to}
      label={item.label}
      icon={item.icon}
      active={active}
      filledIcon={item.filledIcon}
      testId={`nav-${item.id}`}
      onNavigate={onNavigate}
    />
  )
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="text-text px-6 pt-1 pb-1 text-base leading-6 font-medium">{children}</h2>
  )
}

function SignInBlock({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="mx-3 px-3 pt-1 pb-2">
      <p className="text-text text-sm leading-5 font-medium">
        Sign in to like videos, comment, and subscribe.
      </p>
      <Link
        to="/signin"
        onClick={onNavigate}
        data-testid="sidebar-sign-in"
        className="text-link border-link hover:bg-link/10 mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium"
      >
        <CircleUserRound size={24} aria-hidden="true" />
        Sign in
      </Link>
    </div>
  )
}

/**
 * Navigation sidebar.
 *  - Desktop expanded: 240px. Desktop collapsed: 72px icon rail.
 *  - Drawer variant: always expanded (mobile slide-over), no own scroll box.
 */
export function Sidebar({ collapsed = false, sticky = false, inDrawer = false, onNavigate }: SidebarProps) {
  const location = useLocation()
  const { user } = useAuth()
  const [userChannel, setUserChannel] = useState<Channel | null>(null)
  const [subChannels, setSubChannels] = useState<Channel[]>([])
  const [showAllSubs, setShowAllSubs] = useState(false)
  const userId = user?.id ?? null
  const userName = user?.display_name ?? ''

  // Resolve the signed-in user's channel for the "Your channel" row.
  useEffect(() => {
    if (!userId) {
      setUserChannel(null)
      return
    }
    let cancelled = false
    repository
      .ensureUserChannel(userId, userName)
      .then((channel) => {
        if (!cancelled) setUserChannel(channel)
      })
      .catch(() => {
        if (!cancelled) setUserChannel(null)
      })
    return () => {
      cancelled = true
    }
  }, [userId, userName])

  // Subscribed channels (expanded sidebar and drawer). Refresh on navigation so
  // a subscribe click on a channel or watch page shows up right away.
  useEffect(() => {
    if (!userId) {
      setSubChannels([])
      return
    }
    let cancelled = false
    repository
      .getSubscribedChannelIds(userId)
      .then((ids) =>
        Promise.all(ids.map((id) => repository.getChannel(id))).then((channels) =>
          channels.filter((channel): channel is Channel => Boolean(channel)),
        ),
      )
      .then((channels) => {
        if (!cancelled) setSubChannels(channels)
      })
      .catch(() => {
        if (!cancelled) setSubChannels([])
      })
    return () => {
      cancelled = true
    }
  }, [userId, location.pathname, location.search])

  useEffect(() => {
    setShowAllSubs(false)
  }, [userId])

  const yourChannelItem: NavItem | null = user
    ? {
        id: 'your-channel',
        label: 'Your channel',
        icon: CircleUserRound,
        to: userChannel ? `/channel/${encodeURIComponent(userChannel.id)}` : '/feed/you',
        path: userChannel ? `/channel/${encodeURIComponent(userChannel.id)}` : '/feed/you',
        filledIcon: true,
      }
    : null
  const youItems = yourChannelItem ? [yourChannelItem, ...YOU_NAV] : YOU_NAV
  const visibleSubs = showAllSubs ? subChannels : subChannels.slice(0, 5)
  const hasMoreSubs = subChannels.length > 5
  const signedOutRail = !user && !inDrawer

  if (signedOutRail) {
    const railClass = inDrawer
      ? 'bg-bg w-full pb-6'
      : 'bg-bg h-[calc(100dvh-56px)] w-[72px] shrink-0 overflow-x-hidden overflow-y-auto overscroll-contain pt-3 pb-6'
    return (
      <nav aria-label="Main navigation" data-testid="sidebar-rail" className={railClass}>
        {PRIMARY_NAV.map((item) => (
          <RailItem
            key={item.id}
            item={item}
            active={isNavItemActive(item, location.pathname, location.search)}
            onNavigate={onNavigate}
          />
        ))}
        <hr className="border-divider mx-4 my-2" />
        <RailRow
          to="/signin"
          label="You"
          icon={CircleUserRound}
          testId="nav-signin"
          tone="link"
          onNavigate={onNavigate}
        />
      </nav>
    )
  }

  const navClass = inDrawer
    ? 'bg-bg w-full pb-6'
    : `bg-bg h-[calc(100dvh-56px)] shrink-0 overflow-x-hidden overflow-y-auto overscroll-contain pt-3 pb-6 ${
        collapsed ? 'w-[72px]' : 'w-60'
      }${sticky ? ' sticky top-14 self-start' : ''}`

  if (collapsed) {
    return (
      <nav aria-label="Main navigation" data-testid="sidebar-rail" className={navClass}>
        {PRIMARY_NAV.map((item) => (
          <RailItem
            key={item.id}
            item={item}
            active={isNavItemActive(item, location.pathname, location.search)}
            onNavigate={onNavigate}
          />
        ))}
        <hr className="border-divider mx-4 my-2" />
        {user ? (
          youItems.map((item) => (
            <RailItem
              key={item.id}
              item={item}
              active={isNavItemActive(item, location.pathname, location.search)}
              onNavigate={onNavigate}
            />
          ))
        ) : (
          <RailRow
            to="/signin"
            label="Sign in"
            icon={CircleUserRound}
            testId="nav-signin"
            tone="link"
            onNavigate={onNavigate}
          />
        )}
        <hr className="border-divider mx-4 my-2" />
        {EXPLORE_NAV.map((item) => (
          <RailItem
            key={item.id}
            item={item}
            active={isNavItemActive(item, location.pathname, location.search)}
            onNavigate={onNavigate}
          />
        ))}
        <hr className="border-divider mx-4 my-2" />
        {SECONDARY_NAV.map((item) => (
          <RailItem
            key={item.id}
            item={item}
            active={isNavItemActive(item, location.pathname, location.search)}
            onNavigate={onNavigate}
          />
        ))}
      </nav>
    )
  }

  return (
    <nav aria-label="Main navigation" data-testid="sidebar" className={navClass}>
      {/* Home, Shorts, Subscriptions + subscribed channels */}
      <div>
        {PRIMARY_NAV.map((item) => (
          <IconButtonRow
            key={item.id}
            item={item}
            active={isNavItemActive(item, location.pathname, location.search)}
            onNavigate={onNavigate}
          />
        ))}

        {user && visibleSubs.length > 0 && (
          <ul aria-label="Subscribed channels">
            {visibleSubs.map((channel) => {
              const to = `/channel/${encodeURIComponent(channel.id)}`
              const active = location.pathname === to
              return (
                <li key={channel.id}>
                  <Link
                    to={to}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    data-testid={`nav-channel-${channel.id}`}
                    title={channel.name}
                    className={`mx-3 flex h-10 items-center gap-6 rounded-[10px] px-3 text-sm font-medium transition-colors ${itemClass(active)}`}
                  >
                    <Avatar src={channel.avatar_url} name={channel.name} size={24} />
                    <span className="truncate">{channel.name}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}

        {user && hasMoreSubs && (
          <button
            type="button"
            onClick={() => setShowAllSubs((value) => !value)}
            aria-expanded={showAllSubs}
            data-testid="sidebar-subs-toggle"
            className="text-text hover:bg-hover active:bg-active mx-3 flex h-10 w-[calc(100%-24px)] items-center gap-6 rounded-[10px] px-3 text-sm font-medium transition-colors"
          >
            {showAllSubs ? (
              <ChevronUp size={24} aria-hidden="true" className="shrink-0" />
            ) : (
              <ChevronDown size={24} aria-hidden="true" className="shrink-0" />
            )}
            <span className="truncate">{showAllSubs ? 'Show less' : 'Show more'}</span>
          </button>
        )}
      </div>

      <hr className="border-divider mx-3 my-3" />

      {/* You */}
      <section aria-label="You">
        <SectionTitle>You</SectionTitle>
        {user ? (
          youItems.map((item) => (
            <IconButtonRow
              key={item.id}
              item={item}
              active={isNavItemActive(item, location.pathname, location.search)}
              onNavigate={onNavigate}
            />
          ))
        ) : (
          <SignInBlock onNavigate={onNavigate} />
        )}
      </section>

      <hr className="border-divider mx-3 my-3" />

      {/* Explore */}
      <section aria-label="Explore">
        <SectionTitle>Explore</SectionTitle>
        {EXPLORE_NAV.map((item) => (
          <IconButtonRow
            key={item.id}
            item={item}
            active={isNavItemActive(item, location.pathname, location.search)}
            onNavigate={onNavigate}
          />
        ))}
      </section>

      <hr className="border-divider mx-3 my-3" />

      {/* Settings, Report history, Help */}
      <section aria-label="More">
        {SECONDARY_NAV.map((item) => (
          <IconButtonRow
            key={item.id}
            item={item}
            active={isNavItemActive(item, location.pathname, location.search)}
            onNavigate={onNavigate}
          />
        ))}
      </section>

      <footer className="text-text-secondary px-6 pt-4 text-xs leading-5 font-medium">
        {FOOTER_GROUPS.map((group, index) => (
          <p key={index} className={index === 0 ? 'flex flex-wrap gap-x-2' : 'mt-2 flex flex-wrap gap-x-2'}>
            {group.map((link) => (
              <Link
                key={link.feature}
                to={`/coming-soon?feature=${link.feature}`}
                onClick={onNavigate}
                className="hover:text-text"
              >
                {link.label}
              </Link>
            ))}
          </p>
        ))}
        <p className="mt-3">© 2026 Mewtube</p>
      </footer>
    </nav>
  )
}
