import { ExternalLink, ShieldAlert, X } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { BookmarkButton } from '@/components/common/BookmarkButton'
import { Button } from '@/components/common/Button'
import { GUIDE_CATEGORY_LABELS } from '@/lib/essentialsLabels'
import type { ResourceGuide } from '@/types'

interface GuideDetailModalProps {
  guide: ResourceGuide | null
  countryName: string
  isBookmarked: boolean
  isTogglingBookmark?: boolean
  onToggleBookmark: () => void
  onClose: () => void
}

export function GuideDetailModal({
  guide,
  countryName,
  isBookmarked,
  isTogglingBookmark,
  onToggleBookmark,
  onClose,
}: GuideDetailModalProps) {
  if (!guide) return null

  const formattedDate = new Date(guide.lastUpdatedAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B38]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#202B38]/12 bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="sand">{countryName}</Badge>
            <Badge variant="ivory">{GUIDE_CATEGORY_LABELS[guide.category]}</Badge>
            <Badge variant="sage">{guide.language}</Badge>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#202B38]/70 hover:bg-[#F7F5F0] hover:text-[#202B38] cursor-pointer"
            aria-label="Close guide details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2
          id="guide-modal-title"
          className="mt-4 font-serif text-2xl font-semibold text-[#202B38] sm:text-3xl"
        >
          {guide.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#202B38]/80">{guide.description}</p>

        {guide.isDemoContent && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#D7B995]/70 bg-[#D7B995]/20 p-3.5 text-xs text-[#202B38]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{guide.verificationNote}</span>
          </div>
        )}

        <div className="mt-6 space-y-3">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#202B38]/60">
            Step-by-Step Guidance
          </h3>
          <ol className="space-y-3">
            {guide.steps.map((step, index) => (
              <li
                key={step}
                className="flex items-start gap-3 rounded-2xl border border-[#202B38]/8 bg-[#F7F5F0]/60 p-4 text-sm leading-relaxed text-[#202B38]"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#202B38] text-xs font-semibold text-white">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        {guide.usefulLinks.length > 0 && (
          <div className="mt-6 space-y-2.5">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#202B38]/60">
              Useful Official Links
            </h3>
            <div className="flex flex-wrap gap-2">
              {guide.usefulLinks.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#202B38]/15 bg-[#F7F5F0] px-3.5 py-1.5 text-xs font-medium text-[#202B38] hover:border-[#202B38]/40"
                >
                  {link.label}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#202B38]/10 pt-5">
          <span className="text-xs text-[#202B38]/60">Last updated: {formattedDate}</span>
          <div className="flex items-center gap-2">
            <BookmarkButton
              isBookmarked={isBookmarked}
              isBusy={isTogglingBookmark}
              onToggle={onToggleBookmark}
              label={guide.title}
            />
            <Button variant="primary" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
