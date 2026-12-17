import { Download } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'

interface DownloadDialogProps {
  open: boolean
  onClose: () => void
}

const QUALITIES = ['1080p HD', '720p', '360p'] as const

/** YouTube-style Download dialog. Mewtube streams only, so download rows are disabled. */
export function DownloadDialog({ open, onClose }: DownloadDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Download video"
      testId="download-dialog"
      maxWidthClass="max-w-[420px]"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            data-testid="download-dialog-cancel"
            className="text-text hover:bg-hover h-9 rounded-full px-4 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onClose}
            data-testid="download-dialog-ok"
            className="text-link hover:bg-link/10 h-9 rounded-full px-4 text-sm font-medium"
          >
            OK
          </button>
        </>
      }
    >
      <p className="text-text-secondary text-sm leading-5">
        Downloads are not available yet. Mewtube streams videos and does not save files.
      </p>
      <div className="mt-3 flex flex-col" role="radiogroup" aria-label="Download quality">
        {QUALITIES.map((label, index) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={index === 0}
            disabled
            className="text-text disabled:hover:bg-menu-hover flex h-10 items-center gap-3 rounded-lg px-2 text-left text-sm disabled:opacity-70"
          >
            <span
              aria-hidden="true"
              className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                index === 0 ? 'border-link' : 'border-border'
              }`}
            >
              {index === 0 && <span className="bg-link size-2.5 rounded-full" />}
            </span>
            <Download size={18} aria-hidden="true" className="text-text-secondary" />
            <span className="min-w-0 flex-1">{label}</span>
            {index === 0 && <span className="text-text-secondary text-xs">Not available</span>}
          </button>
        ))}
      </div>
    </Dialog>
  )
}
