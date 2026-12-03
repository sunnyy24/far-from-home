import { Flame, Info } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { BookmarkButton } from '@/components/common/BookmarkButton'
import { Card, CardContent } from '@/components/common/Card'
import { FOOD_CATEGORY_LABELS } from '@/lib/essentialsLabels'
import type { FoodItem } from '@/types'

interface FoodItemCardProps {
  item: FoodItem
  countryName: string
  isBookmarked: boolean
  isBusy?: boolean
  onToggleBookmark: () => void
}

export function FoodItemCard({
  item,
  countryName,
  isBookmarked,
  isBusy,
  onToggleBookmark,
}: FoodItemCardProps) {
  return (
    <Card className="flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-14px_rgba(32,43,56,0.14)]">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F7F5F0]">
        <img
          src={item.imageUrl}
          alt={item.name}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant="navy">{countryName}</Badge>
          <Badge variant="ivory">{FOOD_CATEGORY_LABELS[item.category]}</Badge>
        </div>
      </div>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-serif text-lg font-semibold leading-snug text-[#202B38]">
              {item.name}
            </h3>
            <BookmarkButton
              isBookmarked={isBookmarked}
              isBusy={isBusy}
              onToggle={onToggleBookmark}
              label={item.name}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {item.dietaryTags.map((tag) => (
              <Badge key={tag} variant="sage" className="text-[11px]">
                {tag}
              </Badge>
            ))}
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F5F0] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[#202B38]/75">
              <Flame className="h-3 w-3 text-[#D7B995]" aria-hidden="true" />
              {item.spiceLevel} spice
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[#202B38]/75">{item.description}</p>
        </div>

        {item.tips && (
          <div className="flex items-start gap-2 rounded-xl bg-[#F7F5F0] p-3 text-xs leading-relaxed text-[#202B38]/80">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#202B38]/65" aria-hidden="true" />
            <span>{item.tips}</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
