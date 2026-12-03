import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { APP_NAME, APP_TAGLINE } from '@/lib/constants'
import { cn } from '@/utils/cn'

interface LogoProps {
  to?: string
  showTagline?: boolean
  inverted?: boolean
  className?: string
}

export function Logo({ to = '/', showTagline = false, inverted = false, className }: LogoProps) {
  const content = (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-xl transition-transform',
          inverted ? 'bg-[#D7B995] text-[#202B38]' : 'bg-[#202B38] text-[#F7F5F0]',
        )}
      >
        <Compass className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-serif text-lg font-semibold tracking-tight',
            inverted ? 'text-white' : 'text-[#202B38]',
          )}
        >
          {APP_NAME}
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-0.5 text-[11px] font-medium tracking-wide',
              inverted ? 'text-white/70' : 'text-[#202B38]/60',
            )}
          >
            {APP_TAGLINE}
          </span>
        )}
      </span>
    </span>
  )

  return to ? <Link to={to}>{content}</Link> : content
}

