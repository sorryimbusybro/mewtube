import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { NAV_SECTIONS, isNavItemActive, type NavItem } from './navItems'

interface SidebarProps {
  /** Icon-only 72px rail on desktop. */
  collapsed?: boolean
  /** Called after a link is clicked (used to close the mobile drawer). */
  onNavigate?: () => void
}

function SidebarItem({
  item,
  collapsed,
  active,
  onNavigate,
}: {
  item: NavItem
  collapsed: boolean
  active: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon
  if (collapsed) {
    return (
      <Link
        to={item.to}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        data-testid={`nav-${item.id}`}
        title={item.label}
        className={`mx-1 flex flex-col items-center gap-1.5 rounded-[10px] px-1 py-4 text-center text-[10px] leading-3 font-medium transition-colors ${
          active ? 'bg-hover text-text' : 'text-text hover:bg-hover active:bg-active'
        }`}
      >
        <Icon size={24} strokeWidth={active ? 2 : 1.75} aria-hidden="true" />
        <span className="w-full truncate">{item.label}</span>
      </Link>
    )
  }
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      data-testid={`nav-${item.id}`}
      className={`mx-3 flex h-10 items-center gap-6 rounded-[10px] px-3 text-sm font-medium transition-colors ${
        active ? 'bg-hover text-text' : 'text-text hover:bg-hover active:bg-active'
      }`}
    >
      <Icon size={24} strokeWidth={active ? 2 : 1.75} aria-hidden="true" className="shrink-0" />
      <span className="truncate">{item.label}</span>
    </Link>
  )
}

/**
 * Navigation sidebar.
 *  - Desktop expanded: 240px. Desktop collapsed: 72px icon rail.
 *  - Drawer variant: always expanded (mobile slide-over).
 */
export function Sidebar({ collapsed = false, onNavigate }: SidebarProps) {
  const location = useLocation()

  return (
    <nav
      aria-label="Main navigation"
      data-testid={collapsed ? 'sidebar-rail' : 'sidebar'}
      className={`bg-bg h-[calc(100dvh-56px)] shrink-0 overflow-x-hidden overflow-y-auto pt-3 pb-6 ${
        collapsed ? 'w-[72px]' : 'w-60'
      }`}
    >
      {NAV_SECTIONS.map((section, index) => (
        <Fragment key={section.id}>
          {index > 0 && <hr className="border-divider mx-3 my-3" />}
          {section.title && !collapsed && (
            <h2 className="text-text px-6 pt-1 pb-1 text-base leading-6 font-medium">
              {section.title}
            </h2>
          )}
          {section.title && collapsed && (
            <hr className="border-divider mx-4 my-2 first:hidden" aria-hidden="true" />
          )}
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => (
              <li key={item.id}>
                <SidebarItem
                  item={item}
                  collapsed={collapsed}
                  active={isNavItemActive(item, location.pathname, location.search)}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </Fragment>
      ))}

      {!collapsed && (
        <footer className="text-text-secondary px-6 pt-6 text-xs leading-5">
          <p className="font-medium">
            About Press Copyright Contact us Creators Advertise Developers
          </p>
          <p className="mt-3">Terms Privacy Policy &amp; Safety How Mewtube works</p>
          <p className="mt-3">© 2026 Mewtube</p>
        </footer>
      )}
    </nav>
  )
}
