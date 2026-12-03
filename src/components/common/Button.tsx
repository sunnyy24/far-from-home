import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202B38] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F5F0] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-[#202B38] text-white shadow-sm hover:bg-[#2c3a4b] active:scale-[0.99]',
        secondary: 'bg-[#D7B995] text-[#202B38] hover:bg-[#cbb08b] shadow-sm',
        sage: 'bg-[#A7B8A0]/35 text-[#202B38] hover:bg-[#A7B8A0]/50 border border-[#A7B8A0]/60',
        outline:
          'border border-[#202B38]/20 bg-white text-[#202B38] hover:bg-[#F7F5F0] hover:border-[#202B38]/40',
        ghost: 'text-[#202B38] hover:bg-[#202B38]/5',
        danger: 'bg-rose-700 text-white hover:bg-rose-800 shadow-sm',
      },
      size: {
        sm: 'h-9 px-4 text-xs',
        md: 'h-11 px-5 text-sm',
        lg: 'h-12 px-7 text-base',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, children, disabled, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    )
  },
)

Button.displayName = 'Button'

