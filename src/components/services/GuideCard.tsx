import { ArrowUpRight, Calendar, ShieldAlert } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { BookmarkButton } from '@/components/common/BookmarkButton'
import { Button } from '@/components/common/Button'
import { Card, CardContent } from '@/components/common/Card'
import { GUIDE_CATEGORY_LABELS } from '@/lib/essentialsLabels'
import type { ResourceGuide } from '@/types'

interface GuideCardProps {
  guide: ResourceGuide
  countryName: string
  isBookmarked: boolean
  isTogglingBookmark?: boolean
  onToggleBookmark: () => void
  onSelect: () => void
}

export function GuideCard({
  guide,
  countryName,
  isBookmarked,
  isTogglingBookmark,
  onToggleBookmark,
  onSelect,
}: GuideCardProps) {
  const formattedDate = new Date(guide.lastUpdatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <Card className="flex h-full flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-14px_rgba(32,43,56,0.14)]">
      <CardContent className="flex h-full flex-col justify-between gap-4 p-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="sand">{countryName}</Badge>
              <Badge variant="ivory">{GUIDE_CATEGORY_LABELS[guide.category]}</Badge>
              <Badge variant="sage">{guide.language}</Badge>
            </div>
            <BookmarkButton
              isBookmarked={isBookmarked}
              isBusy={isTogglingBookmark}
              onToggle={onToggleBookmark}
              label={guide.title}
            />
          </div>

          <h3 className="font-serif text-lg font-semibold leading-snug text-[#202B38]">
            {guide.title}
          </h3>
          <p className="text-sm leading-relaxed text-[#202B38]/75">{guide.description}</p>
        </div>

        <div className="space-y-3 border-t border-[#202B38]/8 pt-4">
          {guide.isDemoContent && (
            <p className="flex items-start gap-1.5 text-[11px] text-[#202B38]/65">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#202B38]/60" aria-hidden="true" />
              <span>Demo guide — verify details with your university or official local sources.</span>
            </p>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#202B38]/60">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Updated {formattedDate}
            </span>
            <Button variant="outline" size="sm" onClick={onSelect}>
              View steps
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
