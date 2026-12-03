import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

export function LoadingState({
  label = 'Loading your experience...',
  fullScreen = false,
}: {
  label?: string
  fullScreen?: boolean
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 text-center text-[#202B38]/70',
        fullScreen ? 'min-h-screen bg-[#F7F5F0] px-4' : 'py-12',
      )}
    >
      <Loader2 className="h-7 w-7 animate-spin text-[#202B38]" aria-hidden="true" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#202B38]/15 bg-[#F7F5F0]/60 px-6 py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#202B38] shadow-sm">
        {icon}
      </div>
      <h4 className="font-serif text-lg font-semibold text-[#202B38]">{title}</h4>
      <p className="mt-1 max-w-sm text-sm text-[#202B38]/70">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Avatar({
  src,
  name,
  size = 'md',
}: {
  src: string | null | undefined
  name: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'FF'

  const sizeClass = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-12 w-12 text-sm',
    lg: 'h-20 w-20 text-xl',
  }[size]

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Student avatar'}
        className={cn('rounded-full object-cover border border-[#202B38]/10 bg-white', sizeClass)}
      />
    )
  }

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-full bg-[#202B38] font-serif font-semibold text-[#F7F5F0]',
        sizeClass,
      )}
      aria-label={name || 'Student initials'}
    >
      {initials}
    </div>
  )
}

