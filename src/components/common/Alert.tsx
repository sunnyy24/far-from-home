import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { cn } from '@/utils/cn'

export interface AlertProps {
  variant?: 'info' | 'success' | 'error'
  title?: string
  children: ReactNode
  className?: string
}

const styles = {
  info: 'border-[#A7B8A0]/60 bg-[#A7B8A0]/20 text-[#202B38]',
  success: 'border-emerald-300 bg-emerald-50 text-emerald-950',
  error: 'border-rose-300 bg-rose-50 text-rose-900',
}

const icons = {
  info: Info,
  success: CheckCircle2,
  error: AlertCircle,
}

export function Alert({ variant = 'info', title, children, className }: AlertProps) {
  const Icon = icons[variant]
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm', styles[variant], className)}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        {title && <p className="font-semibold">{title}</p>}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  )
}

