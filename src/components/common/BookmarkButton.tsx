import { Bookmark } from 'lucide-react'
import { cn } from '@/utils/cn'

interface BookmarkButtonProps {
  isBookmarked: boolean
  isBusy?: boolean
  onToggle: () => void
  label?: string
}

export function BookmarkButton({
  isBookmarked,
  isBusy = false,
  onToggle,
  label = 'Save resource',
}: BookmarkButtonProps) {
  return (
    <button
      type="button"
      disabled={isBusy}
      onClick={onToggle}
      aria-pressed={isBookmarked}
      aria-label={isBookmarked ? `Remove bookmark: ${label}` : `Bookmark: ${label}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50',
        isBookmarked
          ? 'border-[#202B38] bg-[#202B38] text-white'
          : 'border-[#202B38]/15 bg-white text-[#202B38] hover:border-[#202B38]/35 hover:bg-[#F7F5F0]',
      )}
    >
      <Bookmark
        className={cn('h-3.5 w-3.5', isBookmarked && 'fill-current')}
        aria-hidden="true"
      />
      <span>{isBookmarked ? 'Saved' : 'Save'}</span>
    </button>
  )
}

