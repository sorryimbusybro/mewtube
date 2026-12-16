import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  Bell,
  Clapperboard,
  History,
  ListVideo,
  PlaySquare,
  Upload,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'

interface Preset {
  title: string
  description: string
  icon: LucideIcon
}

/** Routes that exist so navigation never dead-ends, but whose pages arrive later. */
const PRESETS: Record<string, Preset> = {
  shorts: {
    title: 'Shorts',
    description: 'Short vertical videos are planned for a later piece of the build. For now, enjoy the full videos on Home.',
    icon: Clapperboard,
  },
  subscriptions: {
    title: 'Subscriptions',
    description: 'The subscriptions feed arrives in piece 4. You can already subscribe on any watch page.',
    icon: PlaySquare,
  },
  you: {
    title: 'You',
    description: 'Your channel, playlists and settings arrive in piece 4 of the build.',
    icon: UserRound,
  },
  history: {
    title: 'History',
    description: 'Videos you watch will show up here once the library lands in piece 4.',
    icon: History,
  },
  playlists: {
    title: 'Playlists',
    description: 'Create and manage your own playlists in piece 4 of the build.',
    icon: ListVideo,
  },
  upload: {
    title: 'Create',
    description: 'Uploading your own videos arrives in piece 3. The data layer is already ready for it.',
    icon: Upload,
  },
  notifications: {
    title: 'Notifications',
    description: 'Notifications arrive together with subscriptions in piece 4.',
    icon: Bell,
  },
  channel: {
    title: 'Channel',
    description: 'Full channel pages with banners and video tabs arrive in piece 4.',
    icon: UserRound,
  },
  playlist: {
    title: 'Playlist',
    description: 'Playlist pages arrive in piece 4 of the build.',
    icon: ListVideo,
  },
}

interface ComingSoonPageProps {
  preset?: string
}

export function ComingSoonPage({ preset }: ComingSoonPageProps) {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const key = preset ?? params.section ?? 'generic'
  const config: Preset = PRESETS[key] ?? {
    title: 'Coming soon',
    description: 'This page is part of a later piece of the Mewtube build.',
    icon: Clapperboard,
  }

  let { title, description } = config
  const listId = searchParams.get('list')
  if (key === 'playlist' && listId === 'WL') {
    title = 'Watch later'
    description = 'Videos you save with the clock button land here. The full Watch later page arrives in piece 4.'
  } else if (key === 'playlist' && listId === 'LL') {
    title = 'Liked videos'
    description = 'Videos you like land here. The full Liked videos page arrives in piece 4.'
  }

  const Icon = config.icon

  return (
    <div className="px-4 pt-6 sm:pt-12" data-testid="coming-soon-page">
      <EmptyState
        icon={<Icon size={40} strokeWidth={1.5} aria-hidden="true" />}
        title={title}
        description={description}
        action={
          <Link
            to="/"
            className="bg-chip hover:bg-chip-hover text-text inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
          >
            Back to Home
          </Link>
        }
      />
    </div>
  )
}
