import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'

export function NotFoundPage() {
  return (
    <div className="px-4 pt-6 sm:pt-12">
      <EmptyState
        icon={<Compass size={40} strokeWidth={1.5} aria-hidden="true" />}
        title="This page isn't available"
        description="The link may be broken, or the page may have moved."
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
