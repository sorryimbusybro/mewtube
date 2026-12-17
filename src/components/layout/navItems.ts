import {
  Clapperboard,
  Clock,
  Flag,
  Flame,
  Gamepad2,
  GraduationCap,
  History,
  Home,
  ListVideo,
  Music2,
  Newspaper,
  PlaySquare,
  Podcast,
  Radio,
  Settings,
  Shirt,
  ThumbsUp,
  Trophy,
  CircleHelp,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  id: string
  label: string
  icon: LucideIcon
  to: string
  /** Pathname used for the active check. */
  path: string
  /** Fill the icon when the row is active, like YouTube's solid active icons. */
  filledIcon?: boolean
  /** Optional extra check for links that share a path and differ by query string. */
  isActive?: (search: string) => boolean
}

export interface NavSection {
  id: string
  title?: string
  items: NavItem[]
}

export const PRIMARY_NAV: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home, to: '/', path: '/', filledIcon: true },
  { id: 'shorts', label: 'Shorts', icon: Clapperboard, to: '/shorts', path: '/shorts', filledIcon: true },
  {
    id: 'subscriptions',
    label: 'Subscriptions',
    icon: PlaySquare,
    to: '/feed/subscriptions',
    path: '/feed/subscriptions',
    filledIcon: true,
  },
]

/** "You" section rows. "Your channel" is added at runtime when a user is signed in. */
export const YOU_NAV: NavItem[] = [
  { id: 'history', label: 'History', icon: History, to: '/history', path: '/history', filledIcon: true },
  {
    id: 'playlists',
    label: 'Playlists',
    icon: ListVideo,
    to: '/playlists',
    path: '/playlists',
    filledIcon: true,
  },
  {
    id: 'watch-later',
    label: 'Watch later',
    icon: Clock,
    to: '/playlist?list=WL',
    path: '/playlist',
    filledIcon: true,
    isActive: (search) => new URLSearchParams(search).get('list') === 'WL',
  },
  {
    id: 'liked',
    label: 'Liked videos',
    icon: ThumbsUp,
    to: '/playlist?list=LL',
    path: '/playlist',
    filledIcon: true,
    isActive: (search) => new URLSearchParams(search).get('list') === 'LL',
  },
] as NavItem[]

export const EXPLORE_NAV: NavItem[] = [
  {
    id: 'trending',
    label: 'Trending',
    icon: Flame,
    to: '/feed/trending',
    path: '/feed/trending',
    filledIcon: true,
  },
  { id: 'music', label: 'Music', icon: Music2, to: '/feed/music', path: '/feed/music', filledIcon: true },
  {
    id: 'gaming',
    label: 'Gaming',
    icon: Gamepad2,
    to: '/feed/gaming',
    path: '/feed/gaming',
    filledIcon: true,
  },
  {
    id: 'news',
    label: 'News',
    icon: Newspaper,
    to: '/feed/news',
    path: '/feed/news',
  },
  {
    id: 'sports',
    label: 'Sports',
    icon: Trophy,
    to: '/feed/sports',
    path: '/feed/sports',
    filledIcon: true,
  },
  {
    id: 'learning',
    label: 'Learning',
    icon: GraduationCap,
    to: '/feed/learning',
    path: '/feed/learning',
    filledIcon: true,
  },
  { id: 'live', label: 'Live', icon: Radio, to: '/feed/live', path: '/feed/live', filledIcon: true },
  { id: 'fashion', label: 'Fashion', icon: Shirt, to: '/feed/fashion', path: '/feed/fashion', filledIcon: true },
  {
    id: 'podcasts',
    label: 'Podcasts',
    icon: Podcast,
    to: '/feed/podcasts',
    path: '/feed/podcasts',
    filledIcon: true,
  },
]

export const SECONDARY_NAV: NavItem[] = [
  { id: 'settings', label: 'Settings', icon: Settings, to: '/settings', path: '/settings', filledIcon: true },
  { id: 'reports', label: 'Report history', icon: Flag, to: '/reports', path: '/reports' },
  { id: 'help', label: 'Help', icon: CircleHelp, to: '/help', path: '/help' },
]

export const NAV_SECTIONS: NavSection[] = [
  { id: 'primary', items: PRIMARY_NAV },
  { id: 'you', title: 'You', items: YOU_NAV },
  { id: 'explore', title: 'Explore', items: EXPLORE_NAV },
  { id: 'secondary', items: SECONDARY_NAV },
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
  live: { title: 'Live', categoryId: 'live', sort: 'newest' },
  fashion: { title: 'Fashion', categoryId: 'fashion', sort: 'newest' },
  podcasts: { title: 'Podcasts', categoryId: 'podcasts', sort: 'newest' },
}

