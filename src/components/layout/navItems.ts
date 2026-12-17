import {
  Clapperboard,
  Clock,
  Flame,
  Gamepad2,
  GraduationCap,
  History,
  Home,
  Library,
  ListVideo,
  Music2,
  Settings,
  Newspaper,
  PlaySquare,
  ThumbsUp,
  Trophy,
  UserRound,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  id: string
  label: string
  icon: LucideIcon
  to: string
  /** Pathname used for the active check. */
  path: string
  /** Optional extra check for links that share a path and differ by query string. */
  isActive?: (search: string) => boolean
}

export interface NavSection {
  id: string
  title?: string
  items: NavItem[]
}

export const PRIMARY_NAV: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home, to: '/', path: '/' },
  { id: 'shorts', label: 'Shorts', icon: Clapperboard, to: '/shorts', path: '/shorts' },
  {
    id: 'subscriptions',
    label: 'Subscriptions',
    icon: PlaySquare,
    to: '/feed/subscriptions',
    path: '/feed/subscriptions',
  },
]

export const YOU_NAV: NavItem[] = [
  { id: 'you', label: 'You', icon: UserRound, to: '/feed/you', path: '/feed/you' },
  { id: 'history', label: 'History', icon: History, to: '/history', path: '/history' },
  {
    id: 'playlists',
    label: 'Playlists',
    icon: ListVideo,
    to: '/playlists',
    path: '/playlists',
  },
  {
    id: 'watch-later',
    label: 'Watch later',
    icon: Clock,
    to: '/playlist?list=WL',
    path: '/playlist',
    isActive: (search) => new URLSearchParams(search).get('list') === 'WL',
  },
  {
    id: 'liked',
    label: 'Liked videos',
    icon: ThumbsUp,
    to: '/playlist?list=LL',
    path: '/playlist',
    isActive: (search) => new URLSearchParams(search).get('list') === 'LL',
  },
  { id: 'library', label: 'Library', icon: Library, to: '/library', path: '/library' },
  { id: 'settings', label: 'Settings', icon: Settings, to: '/settings', path: '/settings' },
] as NavItem[]

export const EXPLORE_NAV: NavItem[] = [
  { id: 'trending', label: 'Trending', icon: Flame, to: '/feed/trending', path: '/feed/trending' },
  { id: 'music', label: 'Music', icon: Music2, to: '/feed/music', path: '/feed/music' },
  { id: 'gaming', label: 'Gaming', icon: Gamepad2, to: '/feed/gaming', path: '/feed/gaming' },
  { id: 'news', label: 'News', icon: Newspaper, to: '/feed/news', path: '/feed/news' },
  { id: 'sports', label: 'Sports', icon: Trophy, to: '/feed/sports', path: '/feed/sports' },
  {
    id: 'learning',
    label: 'Learning',
    icon: GraduationCap,
    to: '/feed/learning',
    path: '/feed/learning',
  },
]

export const NAV_SECTIONS: NavSection[] = [
  { id: 'primary', items: PRIMARY_NAV },
  { id: 'you', title: 'You', items: YOU_NAV },
  { id: 'explore', title: 'Explore', items: EXPLORE_NAV },
]

export function isNavItemActive(item: NavItem, pathname: string, search: string): boolean {
  if (item.path === '/') return pathname === '/'
  if (pathname !== item.path) return false
  return item.isActive ? item.isActive(search) : true
}

/** Category feeds that render a real video grid at /feed/:section. */
export const CATEGORY_FEEDS: Record<string, { title: string; categoryId: string; sort: 'newest' | 'views' }> = {
  trending: { title: 'Trending', categoryId: 'all', sort: 'views' },
  music: { title: 'Music', categoryId: 'music', sort: 'newest' },
  gaming: { title: 'Gaming', categoryId: 'gaming', sort: 'newest' },
  news: { title: 'News', categoryId: 'news', sort: 'newest' },
  sports: { title: 'Sports', categoryId: 'sports', sort: 'newest' },
  learning: { title: 'Learning', categoryId: 'learning', sort: 'newest' },
}
