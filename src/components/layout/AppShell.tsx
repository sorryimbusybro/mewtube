import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { MobileNav } from './MobileNav'
import { MobileDrawer } from './MobileDrawer'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useAuth } from '@/features/auth/auth-context'
import { readStore, writeStore } from '@/lib/data/localStore'

const SIDEBAR_KEY = 'ui:sidebar-collapsed'

/**
 * App frame: sticky header, persistent desktop sidebar (240px / 72px rail),
 * mobile drawer and bottom navigation, and the routed page content.
 */
export function AppShell() {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const { isDemo } = useAuth()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState<boolean>(() => readStore(SIDEBAR_KEY, false))
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Close the mobile drawer on navigation.
  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname, location.search])

  // Never leave the drawer open when the viewport grows to desktop.
  useEffect(() => {
    if (isDesktop) setDrawerOpen(false)
  }, [isDesktop])

  const handleMenuClick = useCallback(() => {
    if (isDesktop) {
      setCollapsed((current) => {
        const next = !current
        writeStore(SIDEBAR_KEY, next)
        return next
      })
    } else {
      setDrawerOpen(true)
    }
  }, [isDesktop])

  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  return (
    <div className="bg-bg text-text flex min-h-dvh flex-col">
      <Header onMenuClick={handleMenuClick} />
      <div className="flex min-h-0 flex-1">
        {isDesktop && <Sidebar collapsed={collapsed} sticky />}
        <main id="main-content" className="min-w-0 flex-1 pb-16 md:pb-0">
          <Outlet />
        </main>
      </div>
      {drawerOpen && !isDesktop && <MobileDrawer onClose={closeDrawer} showModeBadge={isDemo} />}
      <MobileNav />
    </div>
  )
}
