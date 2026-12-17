import { useEffect, useState } from 'react'
import { Check, Copy, Link2, MessageCircle, Send } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'
import { useToast } from '@/features/toast/toast-context'

interface ShareDialogProps {
  open: boolean
  onClose: () => void
  url: string
}

/** YouTube-style Share dialog with a copyable link row and blue text actions. */
export function ShareDialog({ open, onClose, url }: ShareDialogProps) {
  const { showToast } = useToast()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (open) setCopied(false)
  }, [open])

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      showToast('Link copied to clipboard')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast('Copy the link from the address bar')
    }
  }

  const showUnavailable = (service: string) => {
    showToast(`Sharing to ${service} is not available in this demo`)
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Share"
      testId="share-dialog"
      maxWidthClass="max-w-[440px]"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            data-testid="share-dialog-cancel"
            className="text-text hover:bg-hover h-9 rounded-full px-4 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void copyLink()}
            data-testid="share-copy-button"
            className="text-link hover:bg-link/10 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium"
          >
            {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </>
      }
    >
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Link2
            size={18}
            aria-hidden="true"
            className="text-text-secondary pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
          <input
            readOnly
            value={url}
            aria-label="Video link"
            data-testid="share-link-input"
            onFocus={(event) => event.currentTarget.select()}
            className="border-border bg-search text-text h-10 w-full rounded-lg border pr-3 pl-9 text-sm outline-none"
          />
        </div>
        <button
          type="button"
          aria-label="Copy link"
          onClick={() => void copyLink()}
          className="bg-chip hover:bg-chip-hover text-text inline-flex size-10 shrink-0 items-center justify-center rounded-full"
        >
          {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => showUnavailable('Messages')}
          aria-label="Share to Messages"
          className="bg-chip hover:bg-chip-hover text-text inline-flex size-10 items-center justify-center rounded-full"
        >
          <MessageCircle size={19} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => showUnavailable('email')}
          aria-label="Share by email"
          className="bg-chip hover:bg-chip-hover text-text inline-flex size-10 items-center justify-center rounded-full"
        >
          <Send size={19} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => showUnavailable('social apps')}
          aria-label="Share to social apps"
          className="bg-chip hover:bg-chip-hover text-text inline-flex size-10 items-center justify-center rounded-full"
        >
          <Link2 size={19} aria-hidden="true" />
        </button>
      </div>
    </Dialog>
  )
}
