import { Check, XCircle } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { BookmarkButton } from '@/components/common/BookmarkButton'
import { Card, CardContent } from '@/components/common/Card'
import type { CulturalCategory, CulturalGuide } from '@/types'

const CATEGORY_LABELS: Record<CulturalCategory, string> = {
  traditions: 'Traditions',
  etiquette: 'Local Etiquette',
  dining_customs: 'Dining Customs',
  campus_culture: 'Campus Culture',
}

interface CulturalGuideCardProps {
  guide: CulturalGuide
  countryName: string
  isBookmarked: boolean
  isBusy?: boolean
  onToggleBookmark: () => void
}

export function CulturalGuideCard({
  guide,
  countryName,
  isBookmarked,
  isBusy,
  onToggleBookmark,
}: CulturalGuideCardProps) {
  return (
    <Card className="flex h-full flex-col justify-between">
      <CardContent className="space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="sand">{countryName}</Badge>
            <Badge variant="ivory">{CATEGORY_LABELS[guide.category]}</Badge>
            <Badge variant="sage">{guide.language}</Badge>
          </div>
          <BookmarkButton
            isBookmarked={isBookmarked}
            isBusy={isBusy}
            onToggle={onToggleBookmark}
            label={guide.title}
          />
        </div>

        <div>
          <h3 className="font-serif text-xl font-semibold text-[#202B38]">{guide.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#202B38]/75">{guide.summary}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#A7B8A0]/50 bg-[#A7B8A0]/15 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#202B38]">
              Recommended Do&apos;s
            </p>
            <ul className="mt-2 space-y-1.5">
              {guide.dos.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-[#202B38]/85">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#D7B995]/60 bg-[#D7B995]/15 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#202B38]">
              Good to Avoid
            </p>
            <ul className="mt-2 space-y-1.5">
              {guide.donts.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-[#202B38]/85">
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-700" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

