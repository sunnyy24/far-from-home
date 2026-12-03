import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/utils/cn'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium tracking-wide transition-colors',
  {
    variants: {
      variant: {
        ivory: 'bg-[#F7F5F0] text-[#202B38] border border-[#202B38]/10',
        sage: 'bg-[#A7B8A0]/30 text-[#202B38] border border-[#A7B8A0]/50',
        sand: 'bg-[#D7B995]/35 text-[#202B38] border border-[#D7B995]/60',
        navy: 'bg-[#202B38] text-white',
        outline: 'border border-[#202B38]/20 text-[#202B38]',
      },
    },
    defaultVariants: {
      variant: 'ivory',
    },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

