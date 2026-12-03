import { forwardRef, useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const generatedId = useId()
    const inputId = id || props.name || generatedId
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-[#202B38]">
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            'flex h-11 w-full rounded-xl border border-[#202B38]/15 bg-white px-3.5 py-2 text-sm text-[#202B38] placeholder:text-[#202B38]/40 transition-colors focus:border-[#202B38] focus:outline-none focus:ring-2 focus:ring-[#202B38]/15 disabled:cursor-not-allowed disabled:bg-[#F7F5F0] disabled:text-[#202B38]/60',
            error && 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20',
            className,
          )}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {hint && !error && <p className="text-xs text-[#202B38]/60">{hint}</p>}
        {error && (
          <p className="text-xs font-medium text-rose-600" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  },
)

Input.displayName = 'Input'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const generatedId = useId()
    const inputId = id || props.name || generatedId
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-[#202B38]">
            {label}
          </label>
        )}
        <textarea
          id={inputId}
          ref={ref}
          className={cn(
            'flex min-h-[96px] w-full rounded-xl border border-[#202B38]/15 bg-white px-3.5 py-2.5 text-sm text-[#202B38] placeholder:text-[#202B38]/40 transition-colors focus:border-[#202B38] focus:outline-none focus:ring-2 focus:ring-[#202B38]/15 disabled:cursor-not-allowed disabled:bg-[#F7F5F0]',
            error && 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20',
            className,
          )}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {hint && !error && <p className="text-xs text-[#202B38]/60">{hint}</p>}
        {error && (
          <p className="text-xs font-medium text-rose-600" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  },
)

Textarea.displayName = 'Textarea'
